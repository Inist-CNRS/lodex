// @ts-expect-error TS(2792): Cannot find module '@ezs/core'. Did you mean to se... Remove this comment to see the full error message
import ezs from '@ezs/core';
import {
    createFusible,
    enableFusible,
    disableFusible,
    checkFusible,
} from '@ezs/core/fusible';
// @ts-expect-error TS(2792): Cannot find module 'fetch-with-proxy'. Did you mea... Remove this comment to see the full error message
import fetch from 'fetch-with-proxy';
import progress from './progress';
import { getLoaderForExtension, ProgressStatus } from '@lodex/common';
import { pipeline, Readable } from 'stream';
import config from 'config';
import getLogger from './logger';
import { getImportError } from './importError';
import {
    isUploadCancelled,
    removeUploadChunks,
    removeUploadQueuedMarker,
} from './uploadCancellation';

export const getLoader =
    (loaderName: any, loaderEnvironment: any, loaderHeader: any) =>
    (stream: any) => {
        const env2query = new URLSearchParams(loaderEnvironment);
        return stream
            .pipe(
                ezs('URLConnect', {
                    url: `${config.get('ezs.url')}/loaders/${loaderName}?${env2query}`,
                    streaming: config.get('streaming'),
                    timeout: config.get('workersStreamTimeout'),
                    json: false,
                    encoder: 'transit',
                    header: loaderHeader,
                }),
            )
            .pipe(ezs('unpack'));
    };
export const getCustomLoader = (script: any, loaderEnvironment: any) => {
    return (stream: any) =>
        stream.pipe(ezs('delegate', { script }, loaderEnvironment));
};

// enough to explain an error, without waiting for or keeping a whole page
const MAX_ERROR_ANSWER_LENGTH = 10_000;
const ERROR_ANSWER_TIMEOUT = 5_000;

// the start of the answer of a failed url: a stalled or cut off answer must
// not hide the status
const readErrorAnswer = async (body: NodeJS.ReadableStream & any) => {
    let answer = '';
    const timeout = setTimeout(() => body.destroy(), ERROR_ANSWER_TIMEOUT);
    try {
        for await (const chunk of body) {
            answer += chunk;
            if (answer.length >= MAX_ERROR_ANSWER_LENGTH) {
                break;
            }
        }
    } catch {
        // cut off or stalled: keep what came
    } finally {
        clearTimeout(timeout);
        body.destroy();
    }
    return answer.slice(0, MAX_ERROR_ANSWER_LENGTH);
};

export const getStreamFromUrl = async (url: any) => {
    const response = await fetch(url);
    if (!response.ok) {
        // the status and the answer explain the error to the user
        throw Object.assign(new Error(response.statusText), {
            status: response.status,
            responseText: await readErrorAnswer(response.body),
        });
    }
    return response.body;
};

export const getStreamFromText = (text: any) => {
    return Readable.from([text]);
};

// the uploaded files of an import (several for a several files upload, see
// importFiles) are removed once it ran, or will not run, with its queued
// marker (only on the last one)
const removeUploads = async (
    ctx: any,
    removeChunks: (upload: { filename: string; totalChunks: number }) => any,
) => {
    const { filename, totalChunks, files } = ctx.job?.data || {};
    if (!filename || !totalChunks) {
        return;
    }
    for (const upload of files ?? [{ filename, totalChunks }]) {
        await removeChunks(upload);
    }
    await removeUploadQueuedMarker(filename);
};

// What a queued import that does not run leaves: the chunks of its upload,
// and the progress of the upload
export const discardQueuedImport = async (ctx: any) => {
    await removeUploads(ctx, (upload) => removeUploadChunks(upload.filename));
    // the progress still shows the end of the upload
    if (progress.getStatus(ctx.tenant) === ProgressStatus.UPLOADING_DATASET) {
        progress.finish(ctx.tenant);
    }
};

type ImportFile = {
    filename: string;
    totalChunks: number;
    extension: string;
    name: string;
};

// a file of a several files import that was not imported, and why
export type SkippedFile = {
    name: string;
    code: string;
    detail: string;
    apiMessage?: string;
};

// a loader can read data of another format without failing: it then reads
// no line, and the import must fail
const noLineError = () =>
    Object.assign(new Error('The loader read no line'), {
        code: 'import_error_no_line',
    });

// The write of a file in its staging collection: the one saveStream will do
// in the dataset (see saveParsedStream), so that a row the dataset would
// refuse makes the file fail here. A first import inserts, the next ones
// upsert by uri.
const getStagingDataset = (staging: any, upsert: boolean) => ({
    count: async () => 0,
    insertBatch: (rows: any[]) =>
        upsert
            ? staging.bulkWrite(
                  rows.map((row) =>
                      row.uri
                          ? {
                                updateOne: {
                                    filter: { uri: row.uri },
                                    update: { $set: row },
                                    upsert: true,
                                },
                            }
                          : { insertOne: { document: row } },
                  ),
              )
            : staging.insertMany(rows),
});

// The files of a several files upload, each read by the loader into its own
// staging collection: a file that fails (loader error, no line, a row that
// cannot be saved) is skipped and never touches the dataset. The staged files
// are saved in the dataset at the end only, in their order, as successive
// imports: a cancel before leaves the dataset as it was.
const importFiles = async (
    ctx: any,
    files: ImportFile[],
    parseSource: (source: string, stream: any) => any,
    fusible: string,
): Promise<SkippedFile[]> => {
    const staged: any[] = [];
    const skippedFiles: SkippedFile[] = [];
    const isDatasetEmpty = (await ctx.dataset.count()) === 0;
    try {
        for (const [index, file] of files.entries()) {
            if (!(await checkFusible(fusible))) {
                break;
            }
            const staging = ctx.db.collection(`import_${ctx.job.id}_${index}`);
            try {
                // left by a run of this job that stopped (a stalled job runs again)
                await staging.drop().catch(() => {});
                const { outputStream, readLines } = parseSource(
                    file.filename,
                    ctx.mergeChunks(file.filename, file.totalChunks),
                );
                await ctx.saveStream(outputStream, {
                    tenant: ctx.tenant,
                    dataset: getStagingDataset(
                        staging,
                        !isDatasetEmpty || staged.length > 0,
                    ),
                });
                if (readLines() === 0 && (await checkFusible(fusible))) {
                    throw noLineError();
                }
                staged.push(staging);
            } catch (error) {
                await staging.drop().catch(() => {});
                const { code, detail, apiMessage } = getImportError(
                    error as Error,
                );
                skippedFiles.push({
                    name: file.name,
                    code,
                    detail,
                    apiMessage,
                });
                getLogger(ctx.tenant).warn(`File not imported: ${file.name}`, {
                    code,
                    detail,
                });
                await ctx.job.log(`[Error] ${file.name}: ${code} ${detail}`);
            }
        }
        // cancelled: nothing is saved, the dataset is as before
        if (!(await checkFusible(fusible))) {
            return skippedFiles;
        }
        if (staged.length === 0) {
            throw Object.assign(
                new Error(
                    skippedFiles
                        .map(({ name, detail }) => `${name}: ${detail}`)
                        .join('\n'),
                ),
                { code: 'import_error_no_file' },
            );
        }
        // the rows are counted again while they are saved in the dataset
        progress.start(ctx.tenant, {
            status: ProgressStatus.SAVING_DATASET,
            subLabel: 'imported_lines',
            type: 'import',
        });
        await ctx.saveParsedStream(
            ctx,
            // each cursor is opened when its file is saved: MongoDB kills an
            // idle one after 10 minutes. pipeline passes its error on to the
            // save, and a cancel stops the save, as the breakers of the loader do
            staged.map(
                (staging) => () =>
                    pipeline(
                        staging
                            .find({}, { projection: { _id: 0 } })
                            .sort({ _id: 1 })
                            .stream(),
                        ezs('breaker', { fusible }),
                        () => {},
                    ),
            ),
        );
        return skippedFiles;
    } finally {
        await Promise.all(
            staged.map((staging) => staging.drop().catch(() => {})),
        );
    }
};

// givenFusible: the one the worker created and enabled, which a cancel
// disables (see cancelImportJob): it must not be enabled again
export const startImport = async (
    ctx: any,
    givenFusible?: string,
): Promise<{ cancelled: boolean; skippedFiles?: SkippedFile[] }> => {
    const {
        loaderName,
        url,
        text,
        filename,
        totalChunks,
        extension,
        customLoader,
        files,
    } = ctx.job?.data || {};
    // the upload was cancelled after its import was queued: reported as a
    // cancel, without touching the dataset
    if (filename && totalChunks && (await isUploadCancelled(filename))) {
        await discardQueuedImport(ctx);
        throw new Error('cancelled_import');
    }
    const fusible = givenFusible ?? (await createFusible());
    try {
        // @ts-expect-error TS(2339): Property 'status' does not exist on type 'Progress... Remove this comment to see the full error message
        if (progress.status !== ProgressStatus.SAVING_DATASET) {
            progress.start(ctx.tenant, {
                status: ProgressStatus.SAVING_DATASET,
                subLabel: 'imported_lines',
                type: 'import',
            });
        }
        const parser =
            !loaderName || loaderName === 'automatic'
                ? getLoaderForExtension(extension)
                : loaderName;

        if (!givenFusible) {
            await enableFusible(fusible);
        }
        ctx.job.update({
            ...ctx.job.data,
            fusible,
        });
        // the rows the loader reads from a source, and their count once read
        const parseSource = (source: string, stream: any) => {
            const loaderEnvironment = { source, parser, fusible };
            const parseStream = customLoader
                ? ctx.getCustomLoader(customLoader, {
                      ...loaderEnvironment,
                      parser: parser.concat('/custom'),
                  })
                : ctx.getLoader(
                      parser,
                      loaderEnvironment,
                      `'X-Request-ID:${fusible}`,
                  );
            const inputStream = stream.pipe(ezs('breaker', { fusible }));
            let readLines = 0;
            const outputStream = parseStream(inputStream)
                .pipe(ezs('assign', { path: '_lodexPublished', value: false }))
                .pipe(
                    ezs(function countLine(this: any, data: any, feed: any) {
                        if (this.isLast()) {
                            return feed.close();
                        }
                        readLines += 1;
                        return feed.send(data);
                    }),
                )
                .pipe(ezs('breaker', { fusible }));
            return { outputStream, readLines: () => readLines };
        };

        if (files) {
            const skippedFiles = await importFiles(
                ctx,
                files,
                parseSource,
                fusible,
            );
            progress.start(ctx.tenant, {
                status: ProgressStatus.INDEXATION,
                type: 'import',
            });
            await ctx.dataset.indexColumns();
            return {
                cancelled: !(await checkFusible(fusible)),
                skippedFiles,
            };
        }

        let stream;
        let source = url ? url : filename;
        if (url) {
            stream = await ctx.getStreamFromUrl(url);
        }
        if (filename && totalChunks) {
            stream = ctx.mergeChunks(filename, totalChunks);
        }
        if (text) {
            source = 'text input';
            stream = ctx.getStreamFromText(text);
        }
        const { outputStream, readLines } = parseSource(source, stream);

        await ctx.saveParsedStream(ctx, outputStream);
        // a cancel (cancelJob, stopJobs) cuts the stream without an error:
        // its import is failed already, not for a lack of lines
        if (readLines() === 0 && (await checkFusible(fusible))) {
            throw noLineError();
        }
        progress.start(ctx.tenant, {
            status: ProgressStatus.INDEXATION,
            type: 'import',
        });
        await ctx.dataset.indexColumns();
        // a cancel (cancelJob, stopJobs) disables the fusible. The state of
        // the job cannot tell: Bull also fails a job that stalled, while it
        // still runs here
        return { cancelled: !(await checkFusible(fusible)) };
    } catch (error) {
        const logger = getLogger(ctx.tenant);
        logger.error('Error during import', error);
        // the cause tells the user what went wrong (see importError)
        throw new Error(`Error during import: ${error}`, { cause: error });
    } finally {
        await disableFusible(fusible);
        progress.finish(ctx.tenant);
        // the chunks of a skipped file may be missing: it must not fail
        await removeUploads(ctx, async (upload) => {
            try {
                await ctx.clearChunks(upload.filename, upload.totalChunks);
            } catch {
                // already gone
            }
        });
    }
};
