import type { Job, Queue } from 'bull';
import type Koa from 'koa';
import { getOrCreateWorkerQueue } from '../../workers';
import { cancelJob, getActiveJob } from '../../workers/tools';
import {
    deleteEnrichment,
    enrichmentAction,
    launchAllEnrichment,
    postEnrichment,
    putEnrichment,
    retryEnrichmentOnFailedRow,
} from './enrichment';

jest.mock('../../workers/tools', () => ({
    getActiveJob: jest.fn(),
    cancelJob: jest.fn(),
}));

jest.mock('../../workers');

describe('Enrichment controller', () => {
    let workerQueue: Queue | null = null;
    beforeEach(() => {
        jest.mocked(getOrCreateWorkerQueue).mockImplementation(() => {
            workerQueue = {
                add: jest.fn().mockResolvedValue({ id: 'job-id' }),
            } as unknown as Queue;
            return workerQueue;
        });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('postEnrichment', () => {
        it('should call enrichment create repository method', async () => {
            const ctx = {
                request: { body: { advancedMode: true, name: 'test' } },
                enrichment: { create: jest.fn() },
                configTenant: {},
            };

            await postEnrichment(ctx);

            expect(ctx.enrichment.create).toHaveBeenCalledWith({
                advancedMode: true,
                name: 'test',
            });
        });

        it('should return result as body result', async () => {
            const ctx = {
                request: { body: { advancedMode: true, name: 'test' } },
                enrichment: {
                    create: jest.fn(() => {
                        return { advancedMode: true, name: 'test' };
                    }),
                },
                configTenant: {},
            };

            await postEnrichment(ctx);

            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.body).toStrictEqual({
                advancedMode: true,
                name: 'test',
            });
        });

        it("should set status 403 if there's not result", async () => {
            const ctx = {
                request: { body: 'my enrichment' },
                enrichment: {
                    create: jest.fn(() => null),
                },
                configTenant: {},
            };

            await postEnrichment(ctx);

            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(403);
        });
    });

    describe('putEnrichment', () => {
        it('should delete existing dataset data based on the enrichment name and update it', async () => {
            const ctx = {
                request: {
                    body: {
                        webServiceUrl: 'http://dummy.url',
                        dataSource: 'dataset',
                        sourceColumn: 'dummyColumn',
                    },
                } as Koa.Request,
                db: {
                    collection: jest
                        .fn()
                        .mockImplementation((collectionName) => ({
                            collectionName,
                            idField: '_id',
                            count: () => Promise.resolve(1),
                            find: () => ({
                                limit: () => ({
                                    toArray: () =>
                                        Promise.resolve([{ _id: 42 }]),
                                }),
                            }),
                        })),
                },
                enrichment: {
                    findOneById: jest.fn(() =>
                        Promise.resolve({ name: 'NAME' }),
                    ),
                    update: jest.fn(() =>
                        Promise.resolve('updated enrichment'),
                    ),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                configTenant: {},

                status: 200,
                body: null,
            } as unknown as Koa.Context;

            await putEnrichment(ctx, 42);

            expect(ctx.status).toBe(200);

            expect(ctx.enrichment.findOneById).toHaveBeenCalledWith(42);
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                undefined,
                'NAME',
            );
            expect(ctx.enrichment.update).toHaveBeenCalledWith(
                42,
                expect.objectContaining({
                    webServiceUrl: 'http://dummy.url',
                    sourceColumn: 'dummyColumn',
                }),
            );
            expect(ctx.body).toBe('updated enrichment');
            return;
        });

        it('should return a 403 on error if an error occured', async () => {
            const ctx = {
                request: { body: 'my updated enrichment' } as Koa.Request,
                enrichment: {
                    findOneById: async () => {
                        throw new Error('ERROR!');
                    },
                },
                configTenant: {},
                dataSource: {
                    getDataSources: jest.fn().mockResolvedValue([]),
                    removeAttribute: jest.fn(),
                },
                status: 200,
                body: '',
            } as unknown as Koa.Context;

            await putEnrichment(ctx, 42);

            expect(ctx.status).toBe(403);
            expect(ctx.body).toEqual({ error: 'ERROR!' });
        });
    });

    describe('deleteEnrichment', () => {
        it('should delete existing dataset data based on the enrichment name and then delete it', async () => {
            const ctx = {
                enrichment: {
                    findOneById: jest.fn(() => ({ name: 'NAME' })),
                    delete: jest.fn(),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                precomputed: {
                    removeResultColumn: jest.fn(),
                },
                configTenant: {},
                status: 200,
                body: '',
                tenant: 'default',
            };

            jest.mocked(getActiveJob).mockResolvedValue({
                data: { id: 42, jobType: 'enricher' },
            } as Job);

            await deleteEnrichment(ctx, 42);

            expect(ctx.enrichment.findOneById).toHaveBeenCalledWith(42);
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                undefined,
                'NAME',
            );
            expect(ctx.precomputed.removeResultColumn).toHaveBeenCalledTimes(0);
            expect(ctx.enrichment.delete).toHaveBeenCalledWith(42);
            expect(cancelJob).toHaveBeenCalled();
            expect(ctx.status).toBe(200);
        });
        it('should delete existing dataset data based on the enrichment name and then delete it when DataSource is "dataset"', async () => {
            const ctx = {
                enrichment: {
                    findOneById: jest.fn(() => ({
                        name: 'NAME',
                        dataSource: 'dataset',
                    })),
                    delete: jest.fn(),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                precomputed: {
                    removeResultColumn: jest.fn(),
                },
                configTenant: {},
                status: 200,
                body: '',
                tenant: 'default',
            };
            // @ts-expect-error TS(2339): Property 'mockResolvedValue' does not exist on typ... Remove this comment to see the full error message
            getActiveJob.mockResolvedValue({
                data: { id: 42, jobType: 'enricher' },
            });

            await deleteEnrichment(ctx, 42);

            expect(ctx.enrichment.findOneById).toHaveBeenCalledWith(42);
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                'dataset',
                'NAME',
            );
            expect(ctx.precomputed.removeResultColumn).toHaveBeenCalledTimes(0);
            expect(ctx.enrichment.delete).toHaveBeenCalledWith(42);
            expect(cancelJob).toHaveBeenCalled();
            expect(ctx.status).toBe(200);
        });
        it('should delete existing precomputed data based on the enrichment dataSource and name and then delete it', async () => {
            const ctx = {
                enrichment: {
                    findOneById: jest.fn(() => ({
                        name: 'NAME',
                        dataSource: 'precomputed-1',
                    })),
                    delete: jest.fn(),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                configTenant: {},
                status: 200,
                body: '',
                tenant: 'default',
            };
            // @ts-expect-error TS(2339): Property 'mockResolvedValue' does not exist on typ... Remove this comment to see the full error message
            getActiveJob.mockResolvedValue({
                data: { id: 42, jobType: 'enricher' },
            });

            await deleteEnrichment(ctx, 42);

            expect(ctx.enrichment.findOneById).toHaveBeenCalledWith(42);
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                'precomputed-1',
                'NAME',
            );
            expect(ctx.enrichment.delete).toHaveBeenCalledWith(42);
            expect(cancelJob).toHaveBeenCalled();
            expect(ctx.status).toBe(200);
        });

        it('should return a 404 if the enrichment does not exist', async () => {
            const ctx = {
                enrichment: {
                    findOneById: jest.fn(() => null),
                    delete: jest.fn(),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                configTenant: {},
                status: 200,
                body: '',
                tenant: 'default',
            };

            await deleteEnrichment(ctx, 42);

            expect(ctx.status).toBe(404);
            expect(ctx.body).toEqual({ error: 'Enrichment not found' });
        });

        it('should return a 403 on error if an error occured', async () => {
            const ctx = {
                enrichment: {
                    findOneById: async () => {
                        throw new Error('ERROR!');
                    },
                    delete: jest.fn(),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                configTenant: {},
                status: 200,
                body: '',
                tenant: 'default',
            };

            await deleteEnrichment(ctx, 42);

            expect(ctx.status).toBe(403);
            expect(ctx.body).toEqual({ error: 'ERROR!' });
        });
    });

    describe('enrichmentAction', () => {
        it('should queue manually launched enrichments in FIFO order', async () => {
            const ctx = {
                enrichment: {
                    updateStatus: jest.fn(async () => {}),
                },
                tenant: 'test',
                body: null,
            };

            await enrichmentAction(ctx, 'launch', 1);

            expect(workerQueue?.add).toHaveBeenCalledTimes(1);
            expect(workerQueue?.add).toHaveBeenCalledWith(
                'enricher',
                { id: 1, jobType: 'enricher', tenant: 'test' },
                { jobId: expect.any(String), lifo: false },
            );
        });

        it('should queue manually relaunched enrichments in FIFO order', async () => {
            const ctx = {
                enrichment: {
                    findOneById: jest.fn().mockResolvedValue({
                        name: 'test-enrichment',
                        dataSource: 'dataset',
                    }),
                    updateStatus: jest.fn(async () => {}),
                },
                dataSource: {
                    removeAttribute: jest.fn(async () => {}),
                },
                tenant: 'test',
                body: null,
            };

            await enrichmentAction(ctx, 'relaunch', 1);

            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                'dataset',
                'test-enrichment',
            );
            expect(workerQueue?.add).toHaveBeenCalledTimes(1);
            expect(workerQueue?.add).toHaveBeenCalledWith(
                'enricher',
                { id: 1, jobType: 'enricher', tenant: 'test' },
                { jobId: expect.any(String), lifo: false },
            );
        });
    });

    describe('launchAllEnrichment', () => {
        it('should retrieve all enrichments and create a job for each of them setting their status to pending', async () => {
            const ctx = {
                enrichment: {
                    findAll: jest.fn(() => [
                        {
                            _id: 1,
                            status: 'PENDING',
                        },
                        {
                            _id: 2,
                            status: 'PENDING',
                        },
                    ]),
                    updateStatus: jest.fn(async () => {}),
                },
                dataSource: {
                    getDataSources: jest.fn().mockResolvedValue([]),
                    removeAttribute: jest.fn(async () => {}),
                },
                tenant: 'test',
                body: null,
            } as unknown as Koa.Context;

            await launchAllEnrichment(ctx);

            expect(ctx.enrichment.findAll).toHaveBeenCalled();
            expect(ctx.dataSource.removeAttribute).not.toHaveBeenCalled();
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledTimes(2);
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledWith(
                1,
                'PENDING',
                { jobId: expect.any(String) },
            );
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledWith(
                2,
                'PENDING',
                { jobId: expect.any(String) },
            );
        });
        it('should set the status to pending before queuing the job, with the same job id', async () => {
            const ctx = {
                enrichment: {
                    findAll: jest.fn(() => [{ _id: 1, status: 'FINISHED' }]),
                    updateStatus: jest.fn(async () => {}),
                },
                dataSource: {
                    getDataSources: jest.fn().mockResolvedValue([]),
                    removeAttribute: jest.fn(async () => {}),
                },
                tenant: 'test',
                body: null,
            } as unknown as Koa.Context;

            await launchAllEnrichment(ctx);

            const updateStatus = jest.mocked(ctx.enrichment.updateStatus);
            const add = jest.mocked(workerQueue!.add);
            // the worker can set IN_PROGRESS as soon as the job is queued
            expect(updateStatus.mock.invocationCallOrder[0]).toBeLessThan(
                add.mock.invocationCallOrder[0],
            );
            const { jobId } = updateStatus.mock.calls[0][2] as {
                jobId: string;
            };
            expect(add.mock.calls[0][2]).toEqual({ jobId, lifo: false });
        });
        it('should remove enrichmentAttribute from dataset when its status is FINISHED', async () => {
            const ctx = {
                enrichment: {
                    findAll: jest.fn(() => [
                        {
                            _id: 1,
                            name: 'pending-attribute',
                            status: 'PENDING',
                        },
                        {
                            _id: 2,
                            name: 'finished-attribute',
                            status: 'FINISHED',
                        },
                    ]),
                    updateStatus: jest.fn(async () => {}),
                },

                dataSource: {
                    getDataSources: jest.fn().mockResolvedValue([]),
                    removeAttribute: jest.fn(),
                },
                tenant: 'test',
                body: null,
            } as unknown as Koa.Context;

            await launchAllEnrichment(ctx);

            expect(ctx.enrichment.findAll).toHaveBeenCalled();
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledTimes(1);
            expect(ctx.dataSource.removeAttribute).toHaveBeenCalledWith(
                undefined,
                'finished-attribute',
            );
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledWith(
                1,
                'PENDING',
                { jobId: expect.any(String) },
            );
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledWith(
                2,
                'PENDING',
                { jobId: expect.any(String) },
            );
        });
    });

    describe('retryEnrichmentOnFailedRow', () => {
        it('should retrieve given enrichments and create a job to retry failed dataset rows', async () => {
            const ctx = {
                enrichment: {
                    updateStatus: jest.fn(async () => {}),
                },
                dataSource: {
                    getDataSources: jest.fn(),
                    removeAttribute: jest.fn(),
                },
                tenant: 'test',
            };

            await retryEnrichmentOnFailedRow(ctx, 1);

            expect(ctx.dataSource.removeAttribute).not.toHaveBeenCalled();
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledTimes(1);
            expect(ctx.enrichment.updateStatus).toHaveBeenCalledWith(
                1,
                'PENDING',
                { jobId: expect.any(String) },
            );
            expect(workerQueue?.add).toHaveBeenCalledTimes(1);
            expect(workerQueue?.add).toHaveBeenCalledWith(
                'retry-enricher',
                { id: 1, jobType: 'retry-enricher', tenant: 'test' },
                { jobId: expect.any(String), lifo: false },
            );
        });
    });
});
