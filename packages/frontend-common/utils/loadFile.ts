// @ts-expect-error TS2306
import Resumable from '@recuperateur/resumablejs';
import { DEFAULT_TENANT } from '@lodex/common';

export type LoadFileOptions = {
    // the uploaded fraction of the file, from 0 to 1
    onProgress?: (progress: number) => void;
    // aborting stops the upload, which rejects with upload_cancelled
    signal?: AbortSignal;
    // told about an aborted upload, so that the server drops it
    cancelUrl?: string;
    // sent with every chunk, along with the custom loader
    query?: Record<string, string>;
    // told the identifier and the chunk count of the file once uploaded
    onUploaded?: (upload: { identifier: string; totalChunks: number }) => void;
};

// how long a cancel waits for the server to tell whether it was in time
const CANCEL_REQUEST_TIMEOUT_MS = 5000;

// unique per dataset upload: a later upload of the same file never reuses
// the chunks, nor the import claim, of an earlier one. No underscore: the
// server tells the files of a tenant from another's by it (see
// removeStaleUploadFiles)
// @ts-expect-error TS7006
const generateUploadIdentifier = (file) =>
    [
        file.size,
        file.name.replace(/[^0-9a-zA-Z-]/g, ''),
        Date.now(),
        Math.random().toString(36).slice(2),
    ].join('-');

// the API refuses with a JSON { error }, a proxy with a plain text
const getRefusalMessage = (message: unknown): string => {
    if (typeof message !== 'string') {
        return String(message);
    }
    try {
        const { error } = JSON.parse(message);
        if (typeof error === 'string') {
            return error;
        }
    } catch {
        // not JSON
    }
    return message;
};

// @ts-expect-error TS7006
const getUploadHeaders = (token) => ({
    Authorization: `Bearer ${token}`,
    'X-Lodex-Tenant': sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT,
});

// tells the server to drop an upload: its status, null when it did not answer
const requestUploadCancel = async (
    cancelUrl: string,
    headers: Record<string, string>,
    identifier: string,
): Promise<string | null> => {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), CANCEL_REQUEST_TIMEOUT_MS);
    try {
        const response = await fetch(cancelUrl, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier }),
            signal: timeout.signal,
        });
        const { status } = await response.json();
        return status;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
};

export const loadFile = (
    // @ts-expect-error TS7006
    url,
    // @ts-expect-error TS7006
    file,
    // @ts-expect-error TS7006
    token,
    customLoader: string | null = null,
    { onProgress, signal, cancelUrl, query, onUploaded }: LoadFileOptions = {},
) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(new Error('upload_cancelled'));
            return;
        }

        const headers = getUploadHeaders(token);
        const options = {
            target: url,
            headers,
            multipart: true,
            // the other uploads keep resuming from the chunks already sent
            ...(cancelUrl
                ? {
                      generateUniqueIdentifier: generateUploadIdentifier,
                      // a unique identifier is never resumed
                      testChunks: false,
                  }
                : {}),
        };

        if (customLoader || query) {
            // @ts-expect-error TS2339
            options.query = {
                ...(customLoader ? { customLoader } : {}),
                ...query,
            };
        }

        const resumable = new Resumable(options);
        let identifier: string | null = null;
        let isAborted = false;

        const onAbort = async () => {
            isAborted = true;
            resumable.cancel();
            // the last chunk had already queued the import
            const status =
                cancelUrl && identifier
                    ? await requestUploadCancel(cancelUrl, headers, identifier)
                    : null;
            reject(
                new Error(
                    status === 'import_started'
                        ? 'upload_import_started'
                        : 'upload_cancelled',
                ),
            );
        };
        const stopListening = () =>
            signal?.removeEventListener('abort', onAbort);

        // @ts-expect-error TS7006
        resumable.on('fileSuccess', (uploadedFile, message) => {
            stopListening();
            onUploaded?.({
                identifier: uploadedFile.uniqueIdentifier,
                totalChunks: uploadedFile.chunks.length,
            });
            resolve(message);
        });
        // resumable gives the text of the refusal, then the file
        resumable.on('error', (message: unknown) => {
            stopListening();
            reject(new Error(getRefusalMessage(message)));
        });

        // @ts-expect-error TS7006
        resumable.on('fileAdded', (addedFile) => {
            identifier = addedFile.uniqueIdentifier;
            resumable.upload();
        });
        if (onProgress) {
            // cancelling resets the progress: ignore it
            resumable.on('progress', () => {
                if (!isAborted) {
                    onProgress(resumable.progress());
                }
            });
        }
        signal?.addEventListener('abort', onAbort, { once: true });
        resumable.addFile(file);
    });

export const loadDatasetFile = (
    // @ts-expect-error TS7006
    file,
    // @ts-expect-error TS7006
    token,
    // @ts-expect-error TS7006
    loaderName,
    // @ts-expect-error TS7006
    customLoader,
    options?: LoadFileOptions,
) => {
    const extension = loaderName || file.name.split('.').pop();
    const url = `/api/upload/${extension}`;

    return loadFile(url, file, token, customLoader, {
        ...options,
        cancelUrl: '/api/upload/cancel',
    });
};

// Several files, uploaded one after the other: the server queues one import
// for them all, once the last one is uploaded, with the list of the others
export const loadDatasetFiles = async (
    files: File[],
    token: string,
    loaderName: string,
    customLoader: string | null,
    { onProgress, query, ...options }: LoadFileOptions = {},
) => {
    const previousUploads: {
        identifier: string;
        totalChunks: number;
        name: string;
    }[] = [];
    // the progress covers all the files, by their size
    const allFilesSize = files.reduce((size, file) => size + file.size, 0);
    let previousSize = 0;
    try {
        for (const [index, file] of files.entries()) {
            const isLast = index === files.length - 1;
            const sizeBefore = previousSize;
            await loadDatasetFile(file, token, loaderName, customLoader, {
                ...options,
                onProgress:
                    onProgress &&
                    ((progress) =>
                        onProgress(
                            allFilesSize > 0
                                ? (sizeBefore + progress * file.size) /
                                      allFilesSize
                                : (index + progress) / files.length,
                        )),
                query: {
                    ...query,
                    ...(files.length > 1 && {
                        previousSize: String(sizeBefore),
                        allFilesSize: String(allFilesSize),
                    }),
                    ...(isLast
                        ? previousUploads.length > 0 && {
                              previousUploads: JSON.stringify(previousUploads),
                          }
                        : { deferImport: 'true' }),
                },
                onUploaded: (upload) =>
                    previousUploads.push({ ...upload, name: file.name }),
            });
            previousSize += file.size;
        }
    } catch (error) {
        // the import of the last file needs the files sent before: they
        // are dropped only when it was not queued
        if ((error as Error).message !== 'upload_import_started') {
            const headers = getUploadHeaders(token);
            await Promise.all(
                previousUploads.map(({ identifier }) =>
                    requestUploadCancel(
                        '/api/upload/cancel',
                        headers,
                        identifier,
                    ),
                ),
            );
        }
        throw error;
    }
};

// @ts-expect-error TS7006
export const loadModelFile = (file, token) =>
    loadFile('/api/field/import', file, token);
