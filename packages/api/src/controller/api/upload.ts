import { invalidateRepositories } from '../../services/repositoryMiddleware';
import asyncBusboy from '@recuperateur/async-busboy';
import path from 'path';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';

import config from 'config';
import {
    getExtension,
    type ModelImportType,
    ProgressStatus,
    SITE_INFO_KEYS,
    type SiteDataAddChoice,
    type SiteWizardChoice,
} from '@lodex/common';
import { catalogModels } from '../../services/catalogModel';
import { startDataAddGeneration } from '../../services/siteGeneration/dataAddGeneration';
import { startWizardGeneration } from '../../services/siteGeneration/wizardGeneration';
import { failWizardGeneration } from '../../services/siteGeneration/wizardJobs';
import {
    checkFileExists,
    getUploadedFileSize,
    saveStreamInFile,
    unlinkFile,
} from '../../services/fsHelpers';
import progress from '../../services/progress';
import {
    claimUploadImport,
    getUploadDir,
    isUploadCancelled,
    isUploadQueued,
    markUploadCancelled,
    markUploadQueued,
    removeStaleUploadFiles,
    removeUploadChunks,
} from '../../services/uploadCancellation';

import { randomUUID } from 'node:crypto';
import { getOrCreateWorkerQueue } from '../../workers';
import { IMPORT } from '../../workers/import';

const finishUploadProgress = (tenant: string) => {
    if (progress.getStatus(tenant) === ProgressStatus.UPLOADING_DATASET) {
        progress.finish(tenant);
    }
};

const isTrue = (value: unknown) => value === true || value === 'true';

// Only the fields of the wizard's choice are stored, as texts, and the
// auto-publish flag (a text in the query of a chunk).
// Without a text model id, there is no model to find: null.
const pickSiteWizardChoice = (raw: unknown): SiteWizardChoice | null => {
    const source = (raw ?? {}) as Record<string, unknown>;
    if (typeof source.modelId !== 'string') {
        return null;
    }
    const choice: SiteWizardChoice = { modelId: source.modelId };
    SITE_INFO_KEYS.forEach((key) => {
        const value = source[key];
        if (typeof value === 'string') {
            choice[key] = value;
        }
    });
    if (isTrue(source.autoPublish)) {
        choice.autoPublish = true;
    }
    if (isTrue(source.aiSearch)) {
        choice.aiSearch = true;
    }
    return choice;
};

// The data add choice: both flags are booleans, or the texts of a chunk
const pickSiteDataAddChoice = (raw: unknown): SiteDataAddChoice => {
    const source = (raw ?? {}) as Record<string, unknown>;
    return {
        relaunch: isTrue(source.relaunch),
        autoPublish: isTrue(source.autoPublish),
    };
};

type ImportRefusal = { status: number; error: string };

const answerRefusal = (ctx: any, { status, error }: ImportRefusal) => {
    ctx.status = status;
    ctx.body = { error };
};

type ImportRequest = {
    wizard?: unknown;
    dataAdd?: unknown;
    loaderName: string;
    // the route of the import, and the custom loader it carries
    importType: ModelImportType;
    customLoader?: unknown;
};

// Only an object makes a data add: false, a text... are a plain import
const isDataAddChoice = (value: unknown) =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

// Queues an import (of the wizard, of a data add or a manual one). When the
// request carries the wizard's choice or a data add, the site generation starts first and the import carries its run: a
// refused choice is returned, and nothing is queued. `beforeQueue` runs once
// the generation started. If the import cannot be queued, the generation
// started for it is put in error (it would stay running without any import),
// then the error goes on.
const queueImport = async (
    ctx: any,
    { wizard, dataAdd, loaderName, importType, customLoader }: ImportRequest,
    jobData: Record<string, unknown>,
    beforeQueue?: () => Promise<void>,
): Promise<ImportRefusal | undefined> => {
    const importJobId = randomUUID();
    let siteGenerationRunId: string | undefined;
    let isDataAdd = false;
    // a request with both is a wizard one: the wizard choice wins
    if (wizard !== undefined && wizard !== null) {
        const choice = pickSiteWizardChoice(wizard);
        if (!choice) {
            return { status: 404, error: 'model_not_found' };
        }
        const result = await startWizardGeneration(ctx, choice, importJobId);
        if ('error' in result) {
            return { status: result.status, error: result.error };
        }
        siteGenerationRunId = result.runId;
    } else if (isDataAddChoice(dataAdd)) {
        const result = await startDataAddGeneration(
            ctx,
            pickSiteDataAddChoice(dataAdd),
            { loaderName, importType, customLoader },
            importJobId,
        );
        if ('error' in result) {
            return { status: result.status, error: result.error };
        }
        siteGenerationRunId = result.runId;
        isDataAdd = true;
    }
    try {
        await beforeQueue?.();
        await getOrCreateWorkerQueue(ctx.tenant, 1).add(
            IMPORT, // Name of the job
            {
                ...jobData,
                loaderName,
                tenant: ctx.tenant,
                jobType: IMPORT,
                ...(siteGenerationRunId && { siteGenerationRunId }),
                ...(isDataAdd && { keepDatasetOnCancel: true }),
            },
            { jobId: importJobId },
        );
    } catch (error) {
        if (siteGenerationRunId) {
            await failWizardGeneration(
                ctx,
                siteGenerationRunId,
                (error as Error).message,
            );
        }
        throw error;
    }
};

export const requestToStream = (asyncBusboyImpl: any) => async (req: any) => {
    const { files, fields } = await asyncBusboyImpl(req);
    files[0].once('close', async () => {
        await unlinkFile(files[0].path);
    });
    return { stream: files[0], fields };
};

export const clearUpload = async (ctx: any) => {
    await ctx.dataset.drop({});
    invalidateRepositories(ctx.tenant);
    ctx.body = true;
};

export const prepareUpload = async (ctx: any, next: any) => {
    ctx.requestToStream = requestToStream(asyncBusboy);
    ctx.checkFileExists = checkFileExists;
    ctx.saveStreamInFile = saveStreamInFile;
    ctx.getUploadedFileSize = getUploadedFileSize;
    ctx.isUploadCancelled = isUploadCancelled;
    ctx.claimUploadImport = claimUploadImport;
    ctx.markUploadCancelled = markUploadCancelled;
    ctx.markUploadQueued = markUploadQueued;
    ctx.isUploadQueued = isUploadQueued;
    ctx.removeUploadChunks = removeUploadChunks;
    ctx.removeStaleUploadFiles = removeStaleUploadFiles;
    ctx.catalogModels = catalogModels;
    ctx.availableLoaders = config.get('scripts.loaders');

    try {
        await next();
    } catch (error) {
        progress.throw(ctx.tenant, error);
        ctx.status = 500;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = error.message;
    }
};

export const parseRequest = async (ctx: any, loaderName: any, next: any) => {
    const { stream, fields } = await ctx.requestToStream(ctx.req);

    const {
        resumableChunkNumber,
        resumableIdentifier,
        resumableTotalChunks,
        resumableTotalSize,
        resumableCurrentChunkSize,
        resumableFilename = '',
        customLoader = null,
        modelId,
        siteName,
        siteDescription,
        theme,
        autoPublish,
        dataAdd,
        relaunch,
        deferImport,
        previousUploads,
        previousSize,
        allFilesSize,
    } = fields;

    const extension = getExtension(resumableFilename);
    const chunkNumber = parseInt(resumableChunkNumber, 10);

    const uploadDir = getUploadDir();

    ctx.resumable = {
        totalChunks: parseInt(resumableTotalChunks, 10),
        totalSize: parseInt(resumableTotalSize, 10),
        currentChunkSize: parseInt(resumableCurrentChunkSize, 10),
        filename: `${uploadDir}/${ctx.tenant}_${resumableIdentifier}`,
        extension,
        chunkNumber,
        chunkname: `${uploadDir}/${ctx.tenant}_${resumableIdentifier}.${chunkNumber}`,
        stream,
        customLoader: loaderName === 'custom-loader' ? customLoader : null,
        // the site wizard choice, only used by the last chunk
        choice: modelId
            ? { modelId, siteName, siteDescription, theme, autoPublish }
            : undefined,
        // the data add choice, only used by the last chunk
        dataAdd: isTrue(dataAdd) ? { relaunch, autoPublish } : undefined,
        // a file of a several files upload, but the last: its import waits
        // for the last file, which carries the list of the others
        deferImport: isTrue(deferImport),
        name: resumableFilename,
        previousUploads,
        // the size of the files sent before this one, and of all of them:
        // the progress covers the whole upload
        previousSize: parseInt(previousSize, 10) || 0,
        allFilesSize: parseInt(allFilesSize, 10) || 0,
    };
    await next();
};

type UploadedFile = {
    filename: string;
    totalChunks: number;
    extension: string;
    name: string;
};

// The files uploaded before the last one of a several files upload, as the
// client lists them (JSON): null when the list is invalid. The identifier
// becomes a path: no slash nor dot (see generateUploadIdentifier in loadFile)
export const parsePreviousUploads = (
    raw: unknown,
    uploadDir: string,
    tenant: string,
): UploadedFile[] | null => {
    if (raw === undefined || raw === null || raw === '') {
        return [];
    }
    try {
        const uploads = JSON.parse(String(raw));
        if (!Array.isArray(uploads)) {
            return null;
        }
        const files = uploads.map(({ identifier, totalChunks, name }: any) =>
            typeof identifier === 'string' &&
            /^[0-9a-zA-Z-]+$/.test(identifier) &&
            Number.isInteger(totalChunks) &&
            totalChunks > 0 &&
            typeof name === 'string'
                ? {
                      filename: `${uploadDir}/${tenant}_${identifier}`,
                      totalChunks,
                      extension: getExtension(name),
                      name,
                  }
                : null,
        );
        return files.includes(null) ? null : (files as UploadedFile[]);
    } catch {
        return null;
    }
};

export async function uploadChunkMiddleware(ctx: any, loaderName: any) {
    const {
        chunkname,
        currentChunkSize,
        stream,
        filename,
        totalChunks,
        totalSize,
        extension,
        customLoader,
        choice,
        dataAdd,
        deferImport,
        name,
        previousUploads,
        previousSize = 0,
        allFilesSize = 0,
    } = ctx.resumable;
    if (await ctx.isUploadCancelled(filename)) {
        ctx.status = 409;
        ctx.body = { status: 'cancelled' };
        return;
    }
    if (ctx.resumable.chunkNumber === 1) {
        // a new upload: clean up the files of the old ones, without waiting
        ctx.removeStaleUploadFiles(path.dirname(filename), ctx.tenant);
    }
    if (progress.getProgress(ctx.tenant).status === ProgressStatus.PENDING) {
        progress.start(ctx.tenant, {
            status: ProgressStatus.UPLOADING_DATASET,
            target: 100,
            symbol: '%',
            type: IMPORT,
        });
    }
    if (!(await ctx.checkFileExists(chunkname, currentChunkSize))) {
        await ctx.saveStreamInFile(stream, chunkname);
    }

    // cancelled while this chunk was saved
    if (await ctx.isUploadCancelled(filename)) {
        await ctx.removeUploadChunks(filename);
        finishUploadProgress(ctx.tenant);
        ctx.status = 409;
        ctx.body = { status: 'cancelled' };
        return;
    }

    const uploadedFileSize = await ctx.getUploadedFileSize(
        filename,
        totalChunks,
    );

    const progression =
        allFilesSize > 0
            ? Math.round(
                  ((previousSize + uploadedFileSize) * 100) / allFilesSize,
              )
            : Math.round((uploadedFileSize * 100) / totalSize);
    if (
        progress.getProgress(ctx.tenant).status ===
        ProgressStatus.UPLOADING_DATASET
    ) {
        progress.setProgress(
            ctx.tenant,
            progression === 100 ? 99 : progression,
        );
    }

    if (uploadedFileSize >= totalSize && deferImport) {
        // its chunks wait for the import queued by the last file
        ctx.status = 200;
        ctx.body = { status: 'uploaded' };
        return;
    }

    if (uploadedFileSize >= totalSize) {
        const previousFiles = parsePreviousUploads(
            previousUploads,
            path.dirname(filename),
            ctx.tenant,
        );
        if (!previousFiles) {
            // the upload is dropped: the earlier files, unknown, wait for
            // the stale upload files cleanup
            await ctx.removeUploadChunks(filename);
            finishUploadProgress(ctx.tenant);
            ctx.status = 400;
            ctx.body = { error: 'invalid_previous_uploads' };
            return;
        }
        // another request completing this upload already queues its import
        if (!(await ctx.claimUploadImport(filename))) {
            ctx.status = 200;
            ctx.body = { status: 'pending' };
            return;
        }
        // the files of the upload, dropped when its import is not queued
        const removeUploadedFiles = () =>
            Promise.all(
                [...previousFiles.map((file) => file.filename), filename].map(
                    (uploaded) => ctx.removeUploadChunks(uploaded),
                ),
            );
        let isQueueing = false;
        let refusal: ImportRefusal | undefined;
        try {
            refusal = await queueImport(
                ctx,
                {
                    wizard: choice,
                    dataAdd,
                    loaderName,
                    importType: 'file',
                    customLoader,
                },
                {
                    filename,
                    totalChunks,
                    extension,
                    customLoader,
                    // the import reads each file in turn (see startImport)
                    ...(previousFiles.length > 0 && {
                        files: [
                            ...previousFiles,
                            { filename, totalChunks, extension, name },
                        ],
                    }),
                },
                async () => {
                    // a cancel coming from now on is too late: the import runs
                    isQueueing = true;
                    await ctx.markUploadQueued(filename);
                },
            );
        } catch (error) {
            await removeUploadedFiles();
            finishUploadProgress(ctx.tenant);
            if (isQueueing) {
                throw error;
            }
            // the generation could not start
            ctx.status = 500;
            ctx.body = { error: (error as Error).message };
            return;
        }
        if (refusal) {
            // refused choice: the upload is dropped
            answerRefusal(ctx, refusal);
            await removeUploadedFiles();
            finishUploadProgress(ctx.tenant);
            return;
        }
        ctx.body = {
            status: 'pending',
        };
    }

    ctx.status = 200;
}

export const uploadUrl = async (ctx: any) => {
    const { url, loaderName, customLoader, siteGeneration, dataAdd } =
        ctx.request.body;
    const extension = getExtension(url);
    const refusal = await queueImport(
        ctx,
        {
            wizard: siteGeneration,
            dataAdd,
            loaderName,
            importType: 'url',
            customLoader,
        },
        {
            url,
            extension,
            customLoader,
        },
    );
    if (refusal) {
        answerRefusal(ctx, refusal);
        return;
    }
    ctx.body = {
        status: 'pending',
    };
};

export const uploadText = async (ctx: any) => {
    const { text, loaderName, customLoader, siteGeneration, dataAdd } =
        ctx.request.body;
    const refusal = await queueImport(
        ctx,
        {
            wizard: siteGeneration,
            dataAdd,
            loaderName,
            importType: 'text',
            customLoader,
        },
        { text, customLoader },
    );
    if (refusal) {
        answerRefusal(ctx, refusal);
        return;
    }
    ctx.body = {
        status: 'pending',
    };
};

export const cancelUpload = async (ctx: any) => {
    const { identifier } = ctx.request.body ?? {};
    if (
        typeof identifier !== 'string' ||
        !/^[0-9a-zA-Z_-]+$/.test(identifier)
    ) {
        ctx.status = 400;
        ctx.body = { error: 'invalid_upload_identifier' };
        return;
    }
    const filename = `${getUploadDir()}/${ctx.tenant}_${identifier}`;
    await ctx.markUploadCancelled(filename);
    // the import was queued just before: if it has not started yet, it ends
    // as cancelled on its own (see startImport); either way it needs the
    // chunks, and the client cancels it as a running import
    if (await ctx.isUploadQueued(filename)) {
        ctx.body = { status: 'import_started' };
        return;
    }
    await ctx.removeUploadChunks(filename);
    finishUploadProgress(ctx.tenant);
    ctx.body = { status: 'cancelled' };
};

const app = new Koa();

app.use(prepareUpload);

app.use(
    koaBodyParser({
        formLimit: '10mb',
        textLimit: '10mb',
        jsonLimit: '10mb',
    }),
);
app.use(route.post('/url', uploadUrl));
app.use(route.post('/text', uploadText));
app.use(route.post('/cancel', cancelUpload));

app.use(route.post('/:loaderName', parseRequest));
app.use(route.post('/:loaderName', uploadChunkMiddleware));
app.use(route.del('/clear', clearUpload));

export default app;
