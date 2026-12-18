import { loadDatasetFile, loadDatasetFiles, loadFile } from './loadFile';
// @ts-expect-error TS2306
import Resumable from '@recuperateur/resumablejs';

const mockResumable = {
    handlers: {} as Record<string, (...args: unknown[]) => void>,
    upload: jest.fn(),
    cancel: jest.fn(),
    progress: jest.fn(() => 0),
};

jest.mock('@recuperateur/resumablejs', () =>
    jest.fn().mockImplementation(() => ({
        on: (event: string, handler: (...args: unknown[]) => void) => {
            mockResumable.handlers[event] = handler;
        },
        addFile: (file: File) =>
            mockResumable.handlers.fileAdded?.({
                file,
                uniqueIdentifier: 'upload-id',
            }),
        upload: mockResumable.upload,
        cancel: mockResumable.cancel,
        progress: mockResumable.progress,
    })),
);

const file = new File(['a'], 'a.csv');

describe('loadFile', () => {
    beforeEach(() => {
        mockResumable.handlers = {};
        jest.clearAllMocks();
    });

    it('resolves with the server message once the file is uploaded', async () => {
        const promise = loadFile('/api/upload/csv', file, 'token');
        expect(mockResumable.upload).toHaveBeenCalled();
        mockResumable.handlers.fileSuccess(file, 'done');
        await expect(promise).resolves.toBe('done');
    });

    it.each([
        ['an unknown model', 404, 'model_not_found'],
        ['a model archive that is not a tar', 400, 'model_archive_not_tar'],
        ['a server failure', 500, 'Disk full'],
    ])(
        'rejects with the error the server gave for %s',
        async (_name, _status, error) => {
            const promise = loadFile('/api/upload/csv', file, 'token');
            // resumable gives the response text, then the file
            mockResumable.handlers.error(JSON.stringify({ error }), file);
            await expect(promise).rejects.toThrow(new Error(error));
        },
    );

    it('rejects with the raw message of a refusal that is not JSON', async () => {
        const promise = loadFile('/api/upload/csv', file, 'token');
        mockResumable.handlers.error('Bad Gateway', file);
        await expect(promise).rejects.toThrow(new Error('Bad Gateway'));
    });

    it('sends the query with every chunk, merged with the custom loader', () => {
        loadFile('/api/upload/csv', file, 'token', 'script', {
            query: { modelId: 'a', siteName: 'My site' },
        });
        expect(Resumable).toHaveBeenCalledWith(
            expect.objectContaining({
                query: {
                    customLoader: 'script',
                    modelId: 'a',
                    siteName: 'My site',
                },
            }),
        );
    });

    it('sends the query without custom loader', () => {
        loadFile('/api/upload/csv', file, 'token', null, {
            query: { modelId: 'a' },
        });
        expect(Resumable).toHaveBeenCalledWith(
            expect.objectContaining({ query: { modelId: 'a' } }),
        );
    });

    it('reports the uploaded fraction', () => {
        const onProgress = jest.fn();
        loadFile('/api/upload/csv', file, 'token', null, { onProgress });
        mockResumable.progress.mockReturnValue(0.42);
        mockResumable.handlers.progress();
        expect(onProgress).toHaveBeenCalledWith(0.42);
    });

    it('cancels the upload when aborted', async () => {
        const controller = new AbortController();
        const promise = loadFile('/api/upload/csv', file, 'token', null, {
            signal: controller.signal,
        });
        controller.abort();
        await expect(promise).rejects.toThrow('upload_cancelled');
        expect(mockResumable.cancel).toHaveBeenCalled();
    });

    it('tells the server about a cancelled dataset upload', async () => {
        const fetchMock = jest.fn(async () => ({
            json: async () => ({ status: 'cancelled' }),
        }));
        global.fetch = fetchMock as unknown as typeof fetch;
        const controller = new AbortController();
        const promise = loadDatasetFile(file, 'token', 'csv', null, {
            signal: controller.signal,
        });
        controller.abort();
        await expect(promise).rejects.toThrow('upload_cancelled');
        expect(fetchMock).toHaveBeenCalledWith('/api/upload/cancel', {
            method: 'POST',
            headers: expect.objectContaining({
                Authorization: 'Bearer token',
                'Content-Type': 'application/json',
            }),
            body: JSON.stringify({ identifier: 'upload-id' }),
            signal: expect.any(AbortSignal),
        });
    });

    it('tells when the cancel came after the import was queued', async () => {
        global.fetch = jest.fn(async () => ({
            json: async () => ({ status: 'import_started' }),
        })) as unknown as typeof fetch;
        const controller = new AbortController();
        const promise = loadDatasetFile(file, 'token', 'csv', null, {
            signal: controller.signal,
        });
        controller.abort();
        await expect(promise).rejects.toThrow('upload_import_started');
    });

    it('ignores the progress reset by the cancel', () => {
        const onProgress = jest.fn();
        const controller = new AbortController();
        loadFile('/api/upload/csv', file, 'token', null, {
            onProgress,
            signal: controller.signal,
        }).catch(() => {});
        mockResumable.cancel.mockImplementation(() =>
            mockResumable.handlers.progress(),
        );
        controller.abort();
        expect(onProgress).not.toHaveBeenCalled();
    });

    it('stops listening to the signal once the upload ends', async () => {
        const controller = new AbortController();
        const remove = jest.spyOn(controller.signal, 'removeEventListener');
        const promise = loadFile('/api/upload/csv', file, 'token', null, {
            signal: controller.signal,
        });
        mockResumable.handlers.fileSuccess(file, 'done');
        await promise;
        expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
    });

    it('keeps the default resumable identifier without a cancel url', () => {
        loadFile('/api/upload/csv', file, 'token', null, {
            signal: new AbortController().signal,
        });
        const options = (Resumable as unknown as jest.Mock).mock.calls[0][0];
        expect(options.generateUniqueIdentifier).toBeUndefined();
        expect(options.testChunks).toBeUndefined();
    });

    it('gives each dataset upload a unique identifier', () => {
        // the classic admin upload, without a signal
        loadDatasetFile(file, 'token', 'csv', null);
        const { generateUniqueIdentifier, testChunks } = (
            Resumable as unknown as jest.Mock
        ).mock.calls[0][0];
        // a unique identifier is never resumed
        expect(testChunks).toBe(false);
        const first = generateUniqueIdentifier(file);
        expect(first).toMatch(/^[0-9a-zA-Z-]+$/);
        expect(generateUniqueIdentifier(file)).not.toBe(first);
    });

    it('does not start when already aborted', async () => {
        const controller = new AbortController();
        controller.abort();
        await expect(
            loadFile('/api/upload/csv', file, 'token', null, {
                signal: controller.signal,
            }),
        ).rejects.toThrow('upload_cancelled');
        expect(mockResumable.upload).not.toHaveBeenCalled();
    });
});

describe('loadDatasetFiles', () => {
    beforeEach(() => {
        mockResumable.handlers = {};
        jest.clearAllMocks();
    });

    it('uploads the files in turn, the last one with the list of the others', async () => {
        const files = [new File(['aaa'], 'a.csv'), new File(['b'], 'b.csv')];
        const onProgress = jest.fn();
        const promise = loadDatasetFiles(files, 'token', 'csv', null, {
            onProgress,
        });
        // the progress weighs each file by its size: 3 bytes of 4
        mockResumable.progress.mockReturnValueOnce(1);
        mockResumable.handlers.progress();
        expect(onProgress).toHaveBeenLastCalledWith(0.75);
        mockResumable.handlers.fileSuccess(
            { uniqueIdentifier: '1-a', chunks: [1, 2] },
            'uploaded',
        );
        await new Promise(process.nextTick);
        mockResumable.handlers.fileSuccess(
            { uniqueIdentifier: '2-b', chunks: [1] },
            'pending',
        );
        await promise;
        const queries = (Resumable as jest.Mock).mock.calls.map(
            ([options]) => options.query,
        );
        expect(queries).toEqual([
            { deferImport: 'true', previousSize: '0', allFilesSize: '4' },
            {
                previousSize: '3',
                allFilesSize: '4',
                previousUploads: JSON.stringify([
                    { identifier: '1-a', totalChunks: 2, name: 'a.csv' },
                ]),
            },
        ]);
    });

    it('drops the files sent before when a later one fails', async () => {
        const fetchMock = jest.fn(async () => ({
            json: async () => ({ status: 'cancelled' }),
        }));
        global.fetch = fetchMock as unknown as typeof fetch;
        const files = [new File(['a'], 'a.csv'), new File(['b'], 'b.csv')];
        const promise = loadDatasetFiles(files, 'token', 'csv', null);
        mockResumable.handlers.fileSuccess(
            { uniqueIdentifier: '1-a', chunks: [1] },
            'uploaded',
        );
        await new Promise(process.nextTick);
        mockResumable.handlers.error(
            JSON.stringify({ error: 'model_not_found' }),
        );
        await expect(promise).rejects.toThrow('model_not_found');
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/upload/cancel',
            expect.objectContaining({
                body: JSON.stringify({ identifier: '1-a' }),
            }),
        );
    });

    it('keeps the files sent before once the import is queued', async () => {
        // set by an earlier test
        mockResumable.cancel.mockReset();
        const fetchMock = jest.fn(async () => ({
            json: async () => ({ status: 'import_started' }),
        }));
        global.fetch = fetchMock as unknown as typeof fetch;
        const controller = new AbortController();
        const files = [new File(['a'], 'a.csv'), new File(['b'], 'b.csv')];
        const promise = loadDatasetFiles(files, 'token', 'csv', null, {
            signal: controller.signal,
        });
        mockResumable.handlers.fileSuccess(
            { uniqueIdentifier: '1-a', chunks: [1] },
            'uploaded',
        );
        await new Promise(process.nextTick);
        controller.abort();
        await expect(promise).rejects.toThrow('upload_import_started');
        // the cancel of the last file only
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/upload/cancel',
            expect.objectContaining({
                body: JSON.stringify({ identifier: 'upload-id' }),
            }),
        );
    });
});
