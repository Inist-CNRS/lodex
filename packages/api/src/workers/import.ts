import repositoryMiddleware, {
    invalidateRepositories,
} from '../services/repositoryMiddleware';
import {
    discardQueuedImport,
    startImport,
    getLoader,
    getStreamFromUrl,
    getCustomLoader,
    getStreamFromText,
} from '../services/import';
import { clearChunks, mergeChunks } from '../services/fsHelpers';
import { saveParsedStream } from '../services/saveParsedStream';
import publishDocuments from '../services/publishDocuments';
import publishFacets from '../controller/api/publishFacets';
import saveStream from '../services/saveStream';
import getLogger from '../services/logger';
import { getImportError } from '../services/importError';
import {
    onWizardImportEnd,
    type WizardImportOutcome,
} from '../services/siteGeneration/wizardGeneration';
import {
    createFusible,
    disableFusible,
    enableFusible,
} from '@ezs/core/fusible';
import { CancelWorkerError, cleanWaitingJobsOfType } from './index';

export const IMPORT = 'import';
const CANCELLED_IMPORT = 'cancelled_import';
const listeners: any = [];
// the fusible of each running import job, which stops its pipeline, and the
// import jobs cancelled before it was set: its job only stores it once the
// import has started (see startImport)
const importFusibles = new Map<string, string>();
const importsCancelledBeforeStart = new Set<string>();

// Stops the pipeline of an import job from its first write, even when it has
// not started yet
export const cancelImportJob = async (jobId: string | number) => {
    const fusible = importFusibles.get(String(jobId));
    if (!fusible) {
        importsCancelledBeforeStart.add(String(jobId));
        return;
    }
    await disableFusible(fusible);
};

// What the generation of the wizard learns of the end of its import
const SUCCESS: WizardImportOutcome = { success: true };

const failedImport = (
    message: string,
    cancelled: boolean,
    detail?: string,
): WizardImportOutcome => ({
    success: false,
    cancelled,
    message,
    ...(detail && { detail }),
});

export const processImport = (job: any, done: any) => {
    startJobImport(job)
        .then(async ({ cancelled, skippedFiles }) => {
            job.progress(100);
            notifyListeners(`${job.data.tenant}-import`, {
                isImporting: false,
                success: !cancelled,
                // the files of a several files import that were not imported
                ...(skippedFiles?.length && { skippedFiles }),
            });
            await notifyWizard(
                job,
                cancelled ? failedImport('import_failed', false) : SUCCESS,
            );
            done();
        })
        .catch(async (err: any) => {
            // the dataset of a cancelled import (except a data add's) is
            // dropped, and the wizard notified, before the queue moves to the next job
            try {
                await handleImportError(job, err);
            } catch (e) {
                getLogger(job.data.tenant).error(
                    'Import error handling error',
                    {
                        error: (e as Error).message,
                    },
                );
            }
            done(err);
        });
};

// The generation of the wizard follows the import. Its failure must not
// change the notification of the import: it is only logged.
const notifyWizard = async (
    job: any,
    outcome: WizardImportOutcome,
    preparedCtx?: any,
) => {
    const runId = job.data.siteGenerationRunId;
    if (!runId) {
        return;
    }
    try {
        const ctx = preparedCtx ?? (await prepareContext({ job }));
        await onWizardImportEnd(ctx, runId, outcome);
    } catch (e) {
        getLogger(job.data.tenant).error('Wizard import end error', {
            error: (e as Error).message,
        });
    }
};

// Bull gives back a job that stalled. One that stalled while it ran here is
// never run again (see workers/index); this one stalled because the process
// that ran it died, and it already wrote part of its rows.
const wasInterrupted = async (job: any) =>
    Number(
        await job.queue.client.hget(job.queue.toKey(job.id), 'stalledCounter'),
    ) > 0;

const startJobImport = async (job: any) => {
    notifyListeners(`${job.data.tenant}-import`, {
        isImporting: true,
        success: false,
    });
    // running it again would import everything on top of those rows. Checked
    // before the cleanup: Bull pushes it back where the queue (lifo) picks
    // first, so it would remove the imports waiting behind it, then import
    // nothing
    if (await wasInterrupted(job)) {
        throw Object.assign(new Error('The import was interrupted'), {
            code: 'import_error_interrupted',
        });
    }
    cleanWaitingJobsOfType(job.data.tenant, IMPORT);
    const ctx = await prepareContext({ job });
    const jobId = String(job.id);
    const fusible = await createFusible();
    await enableFusible(fusible);
    // checked and set in the same tick: a cancel cannot slip between
    if (importsCancelledBeforeStart.delete(jobId)) {
        await disableFusible(fusible);
        await discardQueuedImport(ctx);
        throw new CancelWorkerError(CANCELLED_IMPORT);
    }
    importFusibles.set(jobId, fusible);
    try {
        return await startImport(ctx, fusible);
    } finally {
        importFusibles.delete(jobId);
        // startImport disables it, except when the upload was cancelled
        await disableFusible(fusible);
    }
};

const handleImportError = async (job: any, err: any) => {
    const ctx = await prepareContext({ job });
    const cancelled = err instanceof CancelWorkerError;
    // the import of a data add must not empty the dataset it adds to
    if (cancelled && !job.data.keepDatasetOnCancel) {
        await ctx.dataset.drop();
        invalidateRepositories(ctx.tenant);
    }
    // very useful for identifying the origin of production errors.
    const logger = getLogger(ctx.tenant);
    logger.warn('handleImportError', err);
    // an upload cancelled once its import was queued fails the import
    // with a plain error: the generation was stopped all the same
    if (cancelled || err?.message === CANCELLED_IMPORT) {
        notifyListeners(`${job.data.tenant}-import`, {
            isImporting: false,
            success: false,
            message: CANCELLED_IMPORT,
        });
        await notifyWizard(job, failedImport(CANCELLED_IMPORT, true), ctx);
        return;
    }
    // message: what went wrong, for the user
    const { code, detail, apiMessage } = getImportError(err);
    notifyListeners(`${job.data.tenant}-import`, {
        isImporting: false,
        success: false,
        message: code,
        detail,
        apiMessage,
    });
    await notifyWizard(
        job,
        failedImport(
            code,
            false,
            [apiMessage, detail].filter(Boolean).join('\n\n'),
        ),
        ctx,
    );
};

const prepareContext = async (ctx: any) => {
    ctx.tenant = ctx.job.data.tenant;
    await repositoryMiddleware(ctx, () => Promise.resolve());
    ctx.getLoader = getLoader;
    ctx.getCustomLoader = getCustomLoader;
    ctx.getStreamFromUrl = getStreamFromUrl;
    ctx.getStreamFromText = getStreamFromText;
    ctx.mergeChunks = mergeChunks;
    ctx.clearChunks = clearChunks;
    ctx.saveStream = saveStream;
    ctx.saveParsedStream = saveParsedStream;
    ctx.publishDocuments = publishDocuments;
    ctx.publishFacets = publishFacets;
    return ctx;
};

export const addImportListener = (listener: any) => listeners.push(listener);

export const removeImportListener = (listener: any) => {
    const index = listeners.indexOf(listener);
    if (index !== -1) {
        listeners.splice(index, 1);
    }
};

export const notifyListeners = (room: any, payload: any) => {
    listeners.forEach((listener: any) => listener({ room, data: payload }));
};
