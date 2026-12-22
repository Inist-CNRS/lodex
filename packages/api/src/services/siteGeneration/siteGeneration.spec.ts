import { AI_SEARCH_MENU_ROLE, TaskStatus } from '@lodex/common';
import omit from 'lodash/omit';
import { MongoClient } from 'mongodb';
import createSiteGenerationModel, {
    SITE_GENERATION_OWNER,
    type SiteGeneration,
    type SiteGenerationCollection,
    type SiteGenerationStep,
} from '../../models/siteGeneration';
import {
    cancelJob,
    cancelPublisherJob,
    getActiveJob,
    getJobState,
    getPublisherJobStateSince,
    getWaitingJobs,
    queuePublisher,
} from '../../workers/tools';
import { MODEL_IMPORTER } from './wizardJobs';
import { RESOURCE_TITLE_REQUIRED } from '../resourceTitle';
import { countStepsByType } from './buildLaunchSteps';
import { queueEnrichment, queuePrecomputed } from '../launchTasks';
import { invalidateRepositories } from '../repositoryMiddleware';
import {
    advanceSiteGeneration,
    failLostSiteGenerationJob,
    claimSiteGeneration,
    getSiteGenerationView,
    SITE_GENERATION_OWNER_TIMEOUT,
    PUBLICATION_LOST,
    refusedDuringSiteGeneration,
    relaunchSiteGeneration,
    settleStoppingSiteGeneration,
    SITE_GENERATION_MAX_RELAUNCHES,
    stopSiteGeneration,
    type SiteGenerationContext,
} from './siteGeneration';

jest.mock('../launchTasks');
jest.mock('../../workers/tools');

const mockWorkerQueue = { add: jest.fn(), getJob: jest.fn() };
const mockIsJobRunning = jest.fn((_jobId?: string) => false);
jest.mock('../../workers', () => ({
    getOrCreateWorkerQueue: () => mockWorkerQueue,
    isJobRunning: (jobId?: string) => mockIsJobRunning(jobId),
}));
const mockCancelImportJob = jest.fn();
jest.mock('../../workers/import', () => ({
    cancelImportJob: (jobId: string) => mockCancelImportJob(jobId),
}));
jest.mock('../repositoryMiddleware', () => ({
    invalidateRepositories: jest.fn(),
}));

// A job of the queue, as bull gives it
const queueJob = (state: string, finishedOn?: number) => ({
    getState: jest.fn(async () => state),
    remove: jest.fn(),
    finishedOn,
});

type Target = {
    _id: string;
    name?: string;
    status?: string;
    message?: string;
    jobId?: string;
};

const createTargetRepository = () => {
    const targets = new Map<string, Target>();
    return {
        targets,
        findOneById: jest.fn(async (id: string) => {
            const target = targets.get(String(id));
            return target ? { ...target } : null;
        }),
        findStatesByIds: jest.fn(async (ids: string[]) =>
            ids.flatMap((id) => {
                const target = targets.get(String(id));
                return target ? [{ ...target }] : [];
            }),
        ),
        updateStatus: jest.fn(
            async (id: string, status: string, data: object = {}) => {
                const target = targets.get(String(id));
                if (target) {
                    targets.set(String(id), { ...target, ...data, status });
                }
            },
        ),
        cancelByIds: jest.fn(async (ids: string[]) => {
            for (const id of ids) {
                const target = targets.get(String(id));
                if (target) {
                    targets.set(String(id), { ...target, status: 'CANCELED' });
                }
            }
        }),
    };
};

const step = (
    name: string,
    type: SiteGenerationStep['type'],
    position: number,
): SiteGenerationStep => ({
    name,
    type,
    targetId: `${name}-id`,
    position,
    attempts: 0,
});

const STEPS = [
    step('clusterRameau', 'precomputed', 1),
    step('xml', 'enrichment', 2),
    step('resume', 'enrichment', 3),
    step('resumeFr', 'precomputed', 3),
];

describe('siteGeneration service', () => {
    let connection: MongoClient;
    let siteGeneration: SiteGenerationCollection;
    let enrichment: ReturnType<typeof createTargetRepository>;
    let precomputed: ReturnType<typeof createTargetRepository>;
    let ctx: SiteGenerationContext;
    let configTenant: { _id: string; aiSearch?: object; front?: object };
    const configTenantCollection = {
        findLast: jest.fn(async () => configTenant),
        update: jest.fn(async (_id: string, data: typeof configTenant) => {
            configTenant = data;
        }),
    };

    const setStatus = (
        name: string,
        status: string,
        extra: Partial<Target> = {},
    ) => {
        const repository =
            STEPS.find((s) => s.name === name)!.type === 'precomputed'
                ? precomputed
                : enrichment;
        const id = `${name}-id`;
        // Keeps the jobId written when the step was queued
        repository.targets.set(id, {
            ...repository.targets.get(id),
            _id: id,
            ...extra,
            status,
        });
    };

    // The jobId is checked on its own (see "stores the jobId")
    const withoutJobId = ([, id, options]: [unknown, string, object?]) => ({
        id,
        options: omit(options, ['jobId', 'isStillWanted']),
    });
    const queued = () => [
        ...jest.mocked(queuePrecomputed).mock.calls.map(withoutJobId),
        ...jest.mocked(queueEnrichment).mock.calls.map(withoutJobId),
    ];

    // Each queue call writes PENDING on the target, like the real ones
    const mockQueue =
        (repository: () => ReturnType<typeof createTargetRepository>) =>
        async (_ctx: unknown, id: string, options?: { jobId?: string }) => {
            await repository().updateStatus(id, TaskStatus.PENDING, {
                jobId: options?.jobId,
            });
        };

    beforeAll(async () => {
        connection = await MongoClient.connect(
            process.env.MONGODB_URI_FOR_TESTS as string,
            {},
        );
    });

    afterAll(async () => {
        await connection.close();
    });

    beforeEach(async () => {
        // A database of its own: the model spec uses the same collection
        siteGeneration = await createSiteGenerationModel(
            connection.db('lodex_test_site_generation_service'),
        );
        await siteGeneration.deleteMany({});
        enrichment = createTargetRepository();
        precomputed = createTargetRepository();
        configTenant = { _id: 'config', front: { menu: [] } };
        for (const { name } of STEPS) {
            setStatus(name, '');
        }
        jest.mocked(queueEnrichment).mockImplementation(
            mockQueue(() => enrichment),
        );
        jest.mocked(queuePrecomputed).mockImplementation(
            mockQueue(() => precomputed),
        );
        jest.mocked(getWaitingJobs).mockResolvedValue([]);
        jest.mocked(getActiveJob).mockResolvedValue(undefined);
        mockWorkerQueue.getJob.mockResolvedValue(null);
        mockIsJobRunning.mockImplementation(() => false);
        ctx = {
            tenant: 'lodex_test',
            enrichment,
            precomputed,
            dataset: { removeAttribute: jest.fn(), drop: jest.fn() },
            dataSource: { removeAttribute: jest.fn() },
            siteGeneration,
            configTenantCollection,
            field: {
                findResourceTitle: jest
                    .fn()
                    .mockResolvedValue({ name: 'title', overview: 1 }),
            },
        } as unknown as SiteGenerationContext;
    });

    afterEach(async () => {
        jest.clearAllMocks();
        await siteGeneration.deleteMany({});
    });

    // A generation of the wizard, once in its launch phase
    const start = async (
        steps: SiteGenerationStep[],
        { autoPublish }: { autoPublish?: boolean } = {},
    ) => {
        const started = await siteGeneration.startWizard(
            autoPublish ? { choice: { modelId: 'model', autoPublish } } : {},
        );
        return (await siteGeneration.transition(started, {
            phase: 'launch',
            position: steps.length
                ? Math.min(...steps.map((s) => s.position))
                : 0,
            steps,
        }))!;
    };

    // A generation of the wizard, before its launch phase
    const startIn = async (
        phase: 'data' | 'model' | 'settings',
        update: Parameters<SiteGenerationCollection['transition']>[1] = {},
    ) => {
        const started = await siteGeneration.startWizard({
            choice: { modelId: 'model' },
            importJobId: 'import-job',
            estimate: { enrichment: 2, precomputed: 1 },
        });
        return (await siteGeneration.transition(started, {
            phase,
            ...(phase !== 'data' && { modelJobId: 'model-job' }),
            ...update,
        }))!;
    };

    const finishPosition = (position: number) => {
        for (const s of STEPS.filter((s) => s.position === position)) {
            setStatus(s.name, TaskStatus.FINISHED);
        }
    };

    describe('advanceSiteGeneration', () => {
        it('does nothing before the launch phase', async () => {
            const started = await siteGeneration.startWizard({});
            const inModel = await siteGeneration.transition(started, {
                phase: 'model',
                steps: STEPS,
                position: 1,
            });

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([]);
            expect(await siteGeneration.findCurrent()).toEqual(inModel);
        });

        it('queues the first position once', async () => {
            await start(STEPS);

            await advanceSiteGeneration(ctx);
            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: false } },
            ]);

            await advanceSiteGeneration(ctx);
            expect(queued()).toHaveLength(1);

            const generation = await siteGeneration.findCurrent();
            expect(generation?.steps.map((s) => !!s.jobId)).toEqual([
                true,
                false,
                false,
                false,
            ]);
        });

        it('queues the first position of a data add as a relaunch', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: STEPS,
            });
            await siteGeneration.transition(started, {
                phase: 'launch',
                position: 1,
            });

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: true } },
            ]);
        });

        it('ends a data add without step', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: [],
            });
            await siteGeneration.transition(started, { phase: 'launch' });

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([]);
            expect((await siteGeneration.findCurrent())?.status).toBe('done');
        });

        it('moves to the next position once all steps are finished and queues it in the same pass', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            finishPosition(1);

            await advanceSiteGeneration(ctx);
            expect((await siteGeneration.findCurrent())?.position).toBe(2);
            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: false } },
                { id: 'xml-id', options: { lifo: false, relaunch: false } },
            ]);
        });

        it('queues the precomputations of a position before its enrichment', async () => {
            const order: string[] = [];
            jest.mocked(queueEnrichment).mockImplementation(async (_, id) => {
                order.push(id);
            });
            jest.mocked(queuePrecomputed).mockImplementation(async (_, id) => {
                order.push(id);
            });
            await start(STEPS.filter((s) => s.position === 3));

            await advanceSiteGeneration(ctx);

            expect(order).toEqual(['resumeFr-id', 'resume-id']);
        });

        it('does not move on while a step of the position is not finished', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            setStatus('clusterRameau', TaskStatus.ON_HOLD);

            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.position).toBe(1);
        });

        it('counts a finished enrichment with lines in error as finished', async () => {
            await start(STEPS.filter((s) => s.position >= 2));
            await advanceSiteGeneration(ctx);
            setStatus('xml', TaskStatus.FINISHED, {
                errorCount: 12,
            } as Partial<Target>);

            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.position).toBe(3);
        });

        it.each([0, 1, 2])(
            'relaunches a step in error with %i attempts and counts the attempt',
            async (attempts) => {
                const generation = await start(STEPS);
                await siteGeneration.transition(generation, {
                    steps: STEPS.map((s) =>
                        s.position === 1
                            ? {
                                  ...s,
                                  attempts,
                                  jobId: 'job-1',
                              }
                            : s,
                    ),
                });
                setStatus('clusterRameau', TaskStatus.ERROR, {
                    message: 'boom',
                    jobId: 'job-1',
                });

                await advanceSiteGeneration(ctx);

                expect(queued()).toEqual([
                    { id: 'clusterRameau-id', options: { relaunch: true } },
                ]);
                const current = await siteGeneration.findCurrent();
                expect(current?.status).toBe('running');
                expect(current?.steps[0].attempts).toBe(attempts + 1);
                expect(current?.steps[0].lastError).toBe('boom');
            },
        );

        it('relaunches a canceled step as a step in error', async () => {
            await start(STEPS.filter((s) => s.position === 2));
            await advanceSiteGeneration(ctx);
            setStatus('xml', TaskStatus.CANCELED);

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([
                { id: 'xml-id', options: { lifo: false, relaunch: false } },
                { id: 'xml-id', options: { relaunch: true, lifo: false } },
            ]);
        });

        it(`puts the generation in error after ${SITE_GENERATION_MAX_RELAUNCHES} attempts`, async () => {
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, {
                steps: STEPS.map((s) =>
                    s.position === 1
                        ? {
                              ...s,
                              attempts: SITE_GENERATION_MAX_RELAUNCHES,
                              jobId: 'job-1',
                          }
                        : s,
                ),
            });
            setStatus('clusterRameau', TaskStatus.ERROR, { jobId: 'job-1' });

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([]);
            expect((await siteGeneration.findCurrent())?.status).toBe('error');

            await advanceSiteGeneration(ctx);
            expect(queued()).toEqual([]);
        });

        it('treats a deleted target as finished', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            precomputed.targets.delete('clusterRameau-id');

            await advanceSiteGeneration(ctx);
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.position).toBe(2);
            expect(queued().map(({ id }) => id)).toEqual([
                'clusterRameau-id',
                'xml-id',
            ]);
        });

        it('does not crash the pass when a queue call throws', async () => {
            jest.mocked(queuePrecomputed).mockRejectedValue(
                new Error('Precomputed "clusterRameau-id" not found'),
            );
            await start(STEPS);

            await expect(advanceSiteGeneration(ctx)).resolves.toBeUndefined();
            expect(
                (await siteGeneration.findCurrent())?.steps[0].jobId,
            ).toBeDefined();
        });

        it('puts a step in error when queuing it fails, so that a later pass relaunches it', async () => {
            await start(STEPS.filter((s) => s.position === 2));
            jest.mocked(queueEnrichment).mockRejectedValueOnce(
                new Error('Redis is down'),
            );

            await advanceSiteGeneration(ctx);

            const jobId = (await siteGeneration.findCurrent())?.steps[0].jobId;
            expect(enrichment.targets.get('xml-id')).toEqual(
                expect.objectContaining({
                    status: TaskStatus.ERROR,
                    jobId,
                    message: 'Redis is down',
                }),
            );

            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([
                { id: 'xml-id', options: { lifo: false, relaunch: false } },
                { id: 'xml-id', options: { relaunch: true, lifo: false } },
            ]);
            const current = await siteGeneration.findCurrent();
            expect(current?.steps[0].attempts).toBe(1);
            expect(enrichment.targets.get('xml-id')?.status).toBe(
                TaskStatus.PENDING,
            );
        });

        it('ends the generation as done after the last position', async () => {
            await start(STEPS);
            for (const position of [1, 2, 3]) {
                await advanceSiteGeneration(ctx);
                finishPosition(position);
                await advanceSiteGeneration(ctx);
            }

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
            expect(queued()).toHaveLength(STEPS.length);
        });

        it('wants a queued step only while its generation runs it', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            const isStillWanted = jest.mocked(queuePrecomputed).mock.calls[0][2]
                ?.isStillWanted as () => Promise<boolean>;

            expect(await isStillWanted()).toBe(true);

            await stopSiteGeneration(ctx);
            expect(await isStillWanted()).toBe(false);
        });

        it('no longer wants a step relaunched with another jobId', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            const isStillWanted = jest.mocked(queuePrecomputed).mock.calls[0][2]
                ?.isStillWanted as () => Promise<boolean>;
            setStatus('clusterRameau', TaskStatus.ERROR, {
                jobId: (await siteGeneration.findCurrent())?.steps[0].jobId,
            });

            await advanceSiteGeneration(ctx);

            expect(jest.mocked(queuePrecomputed)).toHaveBeenCalledTimes(2);
            expect(await isStillWanted()).toBe(false);
        });

        it('stores the jobId given to each queued step', async () => {
            await start(STEPS);

            await advanceSiteGeneration(ctx);

            const jobId = (await siteGeneration.findCurrent())?.steps[0].jobId;
            expect(jobId).toEqual(expect.any(String));
            expect(jest.mocked(queuePrecomputed).mock.calls[0][2]).toEqual({
                jobId,
                relaunch: false,
                isStillWanted: expect.any(Function),
            });
            expect(precomputed.targets.get('clusterRameau-id')?.jobId).toBe(
                jobId,
            );
        });

        it('does not count the status of an earlier run while the step is being queued', async () => {
            // the winner has not written PENDING yet
            jest.mocked(queuePrecomputed).mockImplementation(async () => {});
            setStatus('clusterRameau', TaskStatus.FINISHED, {
                jobId: 'earlier-run',
            });
            await start(STEPS);

            await advanceSiteGeneration(ctx);
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.position).toBe(1);
            expect((await getSiteGenerationView(ctx))?.steps[0].state).toBe(
                'running',
            );
        });

        it('does not relaunch again a step whose relaunch is being queued', async () => {
            await start(STEPS.filter((s) => s.position === 2));
            await advanceSiteGeneration(ctx);
            setStatus('xml', TaskStatus.ERROR);
            // the winner has not written PENDING yet
            jest.mocked(queueEnrichment).mockImplementation(async () => {});

            await advanceSiteGeneration(ctx);
            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([
                { id: 'xml-id', options: { lifo: false, relaunch: false } },
                { id: 'xml-id', options: { relaunch: true, lifo: false } },
            ]);
            expect(
                (await siteGeneration.findCurrent())?.steps[0].attempts,
            ).toBe(1);
        });

        it('queues each step once when two passes run together', async () => {
            await start(STEPS);

            await Promise.all([
                advanceSiteGeneration(ctx),
                advanceSiteGeneration(ctx),
            ]);
            finishPosition(1);
            await Promise.all([
                advanceSiteGeneration(ctx),
                advanceSiteGeneration(ctx),
            ]);
            await Promise.all([
                advanceSiteGeneration(ctx),
                advanceSiteGeneration(ctx),
            ]);
            setStatus('xml', TaskStatus.ERROR);
            await Promise.all([
                advanceSiteGeneration(ctx),
                advanceSiteGeneration(ctx),
            ]);

            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: false } },
                { id: 'xml-id', options: { lifo: false, relaunch: false } },
                { id: 'xml-id', options: { relaunch: true, lifo: false } },
            ]);
            const current = await siteGeneration.findCurrent();
            expect(current?.position).toBe(2);
            expect(current?.steps[1].attempts).toBe(1);
        });

        it('does nothing without a running generation', async () => {
            await advanceSiteGeneration(ctx);
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, { status: 'stopped' });
            await advanceSiteGeneration(ctx);

            expect(queued()).toEqual([]);
        });
    });

    describe('stopSiteGeneration', () => {
        it('removes the waiting jobs, cancels the targets and stops the generation', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);
            await advanceSiteGeneration(ctx);
            const remove = jest.fn();
            const otherRemove = jest.fn();
            jest.mocked(getWaitingJobs).mockResolvedValue([
                { data: { id: 'xml-id', jobType: 'enricher' }, remove },
                {
                    data: { id: 'other-id', jobType: 'enricher' },
                    remove: otherRemove,
                },
            ] as never);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(remove).toHaveBeenCalled();
            expect(otherRemove).not.toHaveBeenCalled();
            expect(cancelJob).not.toHaveBeenCalled();
            expect(enrichment.targets.get('xml-id')?.status).toBe(
                TaskStatus.CANCELED,
            );
            // a finished step is left as it is
            expect(precomputed.targets.get('clusterRameau-id')?.status).toBe(
                TaskStatus.FINISHED,
            );
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );

            await advanceSiteGeneration(ctx);
            expect(queued()).toHaveLength(2);
        });

        it('cancels the active job of a step', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            jest.mocked(getActiveJob).mockResolvedValue({
                data: { id: 'clusterRameau-id', jobType: 'precomputer' },
            } as never);

            await stopSiteGeneration(ctx);

            expect(cancelJob).toHaveBeenCalledWith(ctx, 'precomputer');
            expect(precomputed.targets.get('clusterRameau-id')?.status).toBe(
                TaskStatus.CANCELED,
            );
        });

        it('cancels a precomputation on hold', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            setStatus('clusterRameau', TaskStatus.ON_HOLD);

            await stopSiteGeneration(ctx);

            expect(precomputed.targets.get('clusterRameau-id')?.status).toBe(
                TaskStatus.CANCELED,
            );
        });

        it('keeps the status and message of a step in error', async () => {
            await start(STEPS);
            await advanceSiteGeneration(ctx);
            setStatus('clusterRameau', TaskStatus.ERROR, { message: 'boom' });

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(precomputed.targets.get('clusterRameau-id')).toEqual(
                expect.objectContaining({
                    status: TaskStatus.ERROR,
                    message: 'boom',
                }),
            );
        });

        it('stops a generation in error', async () => {
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, { status: 'error' });

            expect(await stopSiteGeneration(ctx)).toBe(true);
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('returns false without a running or failed generation', async () => {
            expect(await stopSiteGeneration(ctx)).toBe(false);
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, { status: 'done' });
            expect(await stopSiteGeneration(ctx)).toBe(false);
        });

        it('removes a waiting data import and stops the generation', async () => {
            await startIn('data');
            const job = queueJob('waiting');
            mockWorkerQueue.getJob.mockResolvedValue(job);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(mockWorkerQueue.getJob).toHaveBeenCalledWith('import-job');
            expect(job.remove).toHaveBeenCalled();
            expect(cancelJob).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('cancels an active data import and stops the generation', async () => {
            await startIn('data');
            const job = queueJob('active');
            mockWorkerQueue.getJob.mockResolvedValue(job);
            jest.mocked(getActiveJob).mockResolvedValue({
                id: 'import-job',
                data: { jobType: 'import' },
            } as any);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(job.remove).not.toHaveBeenCalled();
            expect(cancelJob).toHaveBeenCalledWith(ctx, 'import');
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('cancels through its fusible an import Bull failed while it still runs here', async () => {
            // its lock lost, Bull failed it: getActiveJob does not return it
            await startIn('data');
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            mockIsJobRunning.mockImplementation((id) => id === 'import-job');

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(mockCancelImportJob).toHaveBeenCalledWith('import-job');
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('does not cancel an import started by hand meanwhile', async () => {
            await startIn('data');
            // the import of the generation ended meanwhile
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('active'));
            jest.mocked(getActiveJob).mockResolvedValue({
                id: 'manual-import',
                data: { jobType: 'import' },
            } as any);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(cancelJob).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('stops a data phase whose import no longer exists', async () => {
            await startIn('data');

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(cancelJob).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('stops a data add in error in its data phase and keeps the dataset', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: STEPS,
            });
            await siteGeneration.transition(started, {
                status: 'error',
                message: 'bad file',
            });

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).not.toHaveBeenCalled();
            expect(invalidateRepositories).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('stops a data phase in error and empties the dataset', async () => {
            await startIn('data', { status: 'error', message: 'bad file' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).toHaveBeenCalled();
            expect(invalidateRepositories).toHaveBeenCalledWith('lodex_test');
            expect(cancelJob).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('keeps a data phase in error when its dataset cannot be emptied, to stop it again', async () => {
            await startIn('data', { status: 'error', message: 'bad file' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            jest.mocked(ctx.dataset.drop).mockRejectedValueOnce(
                new Error('drop failed'),
            );

            await expect(stopSiteGeneration(ctx)).rejects.toThrow(
                'drop failed',
            );
            expect(invalidateRepositories).not.toHaveBeenCalled();
            const failed = await siteGeneration.findCurrent();
            expect(failed?.status).toBe('error');
            expect(failed?.message).toBe('bad file');

            expect(await stopSiteGeneration(ctx)).toBe(true);
            expect(ctx.dataset.drop).toHaveBeenCalledTimes(2);
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('cancels the import of a data phase in error that still runs here', async () => {
            // put in error while its import still ran (an older instance of
            // the site did not find it in its own Redis)
            await startIn('data', { status: 'error', message: 'lost' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            mockIsJobRunning.mockImplementation((id) => id === 'import-job');

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(mockCancelImportJob).toHaveBeenCalledWith('import-job');
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('removes the waiting import of a data phase in error', async () => {
            await startIn('data', { status: 'error', message: 'lost' });
            const job = queueJob('waiting');
            mockWorkerQueue.getJob.mockResolvedValue(job);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(job.remove).toHaveBeenCalled();
        });

        it('lets the cancelled import of a running data phase empty the dataset', async () => {
            await startIn('data');
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('active'));

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).not.toHaveBeenCalled();
        });

        it.each(['model', 'settings'] as const)(
            'removes a waiting model job in the %s phase',
            async (phase) => {
                await startIn(phase);
                const job = queueJob('waiting');
                mockWorkerQueue.getJob.mockResolvedValue(job);

                expect(await stopSiteGeneration(ctx)).toBe(true);

                expect(mockWorkerQueue.getJob).toHaveBeenCalledWith(
                    'model-job',
                );
                expect(job.remove).toHaveBeenCalled();
                expect((await siteGeneration.findCurrent())?.status).toBe(
                    'stopped',
                );
            },
        );

        it('lets a model job Bull failed while it still runs here end the generation', async () => {
            await startIn('model');
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            mockIsJobRunning.mockImplementation((id) => id === 'model-job');

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopping',
            );
        });

        it('lets an active model job end the generation, and refuses a second stop', async () => {
            await startIn('model');
            const job = queueJob('active');
            mockWorkerQueue.getJob.mockResolvedValue(job);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(job.remove).not.toHaveBeenCalled();
            expect(cancelJob).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopping',
            );

            expect(await stopSiteGeneration(ctx)).toBe(false);
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopping',
            );
        });

        it('stops a model phase whose job no longer exists', async () => {
            await startIn('settings');

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('stops a model phase in error', async () => {
            await startIn('model', { status: 'error', message: 'boom' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });
    });

    describe('settleStoppingSiteGeneration', () => {
        it.each([
            ['no longer exists', null],
            ['completed', 'completed'],
            ['failed', 'failed'],
        ])(
            'stops a stopping generation whose model job %s',
            async (_name, state) => {
                await startIn('model', { status: 'stopping' });
                mockWorkerQueue.getJob.mockResolvedValue(
                    state ? queueJob(state) : null,
                );

                await settleStoppingSiteGeneration(ctx);

                expect(mockWorkerQueue.getJob).toHaveBeenCalledWith(
                    'model-job',
                );
                expect((await siteGeneration.findCurrent())?.status).toBe(
                    'stopped',
                );
            },
        );

        it('leaves a stopping generation whose model job still runs here', async () => {
            // Bull lost its lock and failed it: it still runs
            const generation = await startIn('model', { status: 'stopping' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            mockIsJobRunning.mockImplementation(
                (jobId) => jobId === 'model-job',
            );

            await settleStoppingSiteGeneration(ctx);

            expect(await siteGeneration.findCurrent()).toEqual(generation);
        });

        it.each(['active', 'waiting'])(
            'leaves a stopping generation whose model job is %s',
            async (state) => {
                const generation = await startIn('settings', {
                    status: 'stopping',
                });
                mockWorkerQueue.getJob.mockResolvedValue(queueJob(state));

                await settleStoppingSiteGeneration(ctx);

                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it.each(['running', 'error', 'done', 'stopped'] as const)(
            'leaves a %s generation alone',
            async (status) => {
                const generation = await startIn('model', { status });

                await settleStoppingSiteGeneration(ctx);

                expect(mockWorkerQueue.getJob).not.toHaveBeenCalled();
                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it('does nothing without a generation', async () => {
            await settleStoppingSiteGeneration(ctx);

            expect(mockWorkerQueue.getJob).not.toHaveBeenCalled();
        });
    });

    describe('failLostSiteGenerationJob', () => {
        // the generations below were updated well before the grace period
        let now: Date;
        beforeEach(() => {
            now = new Date(Date.now() + 2 * 60_000);
        });
        const finishedAgo = (seconds: number) => now.getTime() - seconds * 1000;

        it('leaves a generation updated within the grace period', async () => {
            // its job may not be queued yet
            const generation = await startIn('data');

            await failLostSiteGenerationJob(
                ctx,
                new Date(generation.updatedAt.getTime() + 10_000),
            );

            expect(await siteGeneration.findCurrent()).toEqual(generation);
        });

        it('measures the grace period from the last move, not from the heartbeat', async () => {
            const generation = await startIn('data');
            const later = new Date(generation.updatedAt.getTime() + 2 * 60_000);
            // the heartbeat keeps updatedAt fresh for older instances
            await siteGeneration.updateOne({}, { $set: { updatedAt: later } });

            await failLostSiteGenerationJob(ctx, later);

            expect((await siteGeneration.findCurrent())?.status).toBe('error');
        });

        it('puts in error a generation updated long ago whose job is missing', async () => {
            const generation = await startIn('data');

            await failLostSiteGenerationJob(
                ctx,
                new Date(generation.updatedAt.getTime() + 2 * 60_000),
            );

            expect((await siteGeneration.findCurrent())?.status).toBe('error');
        });

        const cases = [
            ['data', 'import-job'],
            ['model', 'model-job'],
            ['settings', 'model-job'],
        ] as const;

        it.each(cases)(
            'puts in error a %s phase whose job no longer exists',
            async (phase, jobId) => {
                await startIn(phase);

                await failLostSiteGenerationJob(ctx, now);

                expect(mockWorkerQueue.getJob).toHaveBeenCalledWith(jobId);
                expect(await siteGeneration.findCurrent()).toEqual(
                    expect.objectContaining({
                        status: 'error',
                        phase,
                        message: 'site_generation_job_lost',
                    }),
                );
            },
        );

        // it had stalled once already: Bull failed it when the API restarted
        it.each(cases)(
            'tells a %s phase whose job died with the server restart',
            async (phase) => {
                await startIn(phase);
                mockWorkerQueue.getJob.mockResolvedValue({
                    ...queueJob('failed', finishedAgo(61)),
                    failedReason: 'job stalled more than allowable limit',
                });

                await failLostSiteGenerationJob(ctx, now);

                expect(await siteGeneration.findCurrent()).toEqual(
                    expect.objectContaining({
                        status: 'error',
                        message: 'site_generation_job_interrupted',
                    }),
                );
            },
        );

        it.each(cases)(
            'puts in error a %s phase whose job ended long ago',
            async (phase) => {
                for (const state of ['completed', 'failed']) {
                    await siteGeneration.deleteMany({});
                    await startIn(phase);
                    mockWorkerQueue.getJob.mockResolvedValue(
                        queueJob(state, finishedAgo(61)),
                    );

                    await failLostSiteGenerationJob(ctx, now);

                    expect((await siteGeneration.findCurrent())?.status).toBe(
                        'error',
                    );
                }
            },
        );

        it.each(['completed', 'failed'])(
            'leaves a generation whose job is %s within the grace period',
            async (state) => {
                // its end hook has not run yet
                const generation = await startIn('data');
                mockWorkerQueue.getJob.mockResolvedValue(
                    queueJob(state, finishedAgo(10)),
                );

                await failLostSiteGenerationJob(ctx, now);

                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it.each(cases)(
            'leaves a %s phase whose job Bull failed but still runs here',
            async (phase, jobId) => {
                // its lock lost: Bull stalled it twice, the import goes on
                const generation = await startIn(phase);
                mockWorkerQueue.getJob.mockResolvedValue(
                    queueJob('failed', finishedAgo(120)),
                );
                mockIsJobRunning.mockImplementation((id) => id === jobId);

                await failLostSiteGenerationJob(ctx, now);

                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it.each(['active', 'waiting', 'delayed', 'paused'])(
            'leaves a generation whose job is %s',
            async (state) => {
                const generation = await startIn('model');
                mockWorkerQueue.getJob.mockResolvedValue(queueJob(state));

                await failLostSiteGenerationJob(ctx, now);

                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it.each(['error', 'stopping', 'done', 'stopped'] as const)(
            'leaves a %s generation alone',
            async (status) => {
                const generation = await startIn('data', { status });

                await failLostSiteGenerationJob(ctx, now);

                expect(mockWorkerQueue.getJob).not.toHaveBeenCalled();
                expect(await siteGeneration.findCurrent()).toEqual(generation);
            },
        );

        it('leaves a launch phase alone', async () => {
            const generation = await start(STEPS);

            await failLostSiteGenerationJob(ctx, now);

            expect(mockWorkerQueue.getJob).not.toHaveBeenCalled();
            expect(await siteGeneration.findCurrent()).toEqual(generation);
        });

        it('does nothing without a generation', async () => {
            await failLostSiteGenerationJob(ctx, now);

            expect(mockWorkerQueue.getJob).not.toHaveBeenCalled();
        });
    });

    describe('relaunchSiteGeneration', () => {
        it('relaunches the steps in error of a failed generation', async () => {
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, {
                status: 'error',
                steps: STEPS.map((s) =>
                    s.position === 1
                        ? {
                              ...s,
                              attempts: SITE_GENERATION_MAX_RELAUNCHES,
                              jobId: 'job-1',
                          }
                        : s,
                ),
            });
            setStatus('clusterRameau', TaskStatus.ERROR, { jobId: 'job-1' });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: true } },
            ]);
            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('running');
            expect(current?.steps[0].attempts).toBe(0);
        });

        it('stops a data phase in error and empties the dataset', async () => {
            await startIn('data', { status: 'error', message: 'bad file' });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).toHaveBeenCalled();
            expect(invalidateRepositories).toHaveBeenCalledWith('lodex_test');
            expect(mockWorkerQueue.add).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('keeps a data phase in error when its dataset cannot be emptied, to relaunch it again', async () => {
            await startIn('data', { status: 'error', message: 'bad file' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            jest.mocked(ctx.dataset.drop).mockRejectedValueOnce(
                new Error('drop failed'),
            );

            await expect(relaunchSiteGeneration(ctx)).rejects.toThrow(
                'drop failed',
            );
            expect(invalidateRepositories).not.toHaveBeenCalled();
            const failed = await siteGeneration.findCurrent();
            expect(failed?.status).toBe('error');
            expect(failed?.message).toBe('bad file');

            expect(await relaunchSiteGeneration(ctx)).toBe(true);
            expect(ctx.dataset.drop).toHaveBeenCalledTimes(2);
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('cancels the import of a data phase in error that still runs here', async () => {
            await startIn('data', { status: 'error', message: 'lost' });
            mockWorkerQueue.getJob.mockResolvedValue(queueJob('failed'));
            mockIsJobRunning.mockImplementation((id) => id === 'import-job');

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(mockCancelImportJob).toHaveBeenCalledWith('import-job');
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('removes the waiting import of a data phase in error', async () => {
            await startIn('data', { status: 'error', message: 'lost' });
            const job = queueJob('waiting');
            mockWorkerQueue.getJob.mockResolvedValue(job);

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(job.remove).toHaveBeenCalled();
        });

        it('stops a data add in error in its data phase and keeps the dataset', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: STEPS,
            });
            await siteGeneration.transition(started, {
                status: 'error',
                message: 'bad file',
            });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).not.toHaveBeenCalled();
            expect(invalidateRepositories).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('relaunches the launch phase of a data add in error before any step was launched', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: STEPS,
                estimate: countStepsByType(STEPS),
            });
            await siteGeneration.transition(started, {
                status: 'error',
                phase: 'launch',
                position: 1,
                message: 'boom',
            });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect(ctx.dataset.drop).not.toHaveBeenCalled();
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'running',
            );
            await advanceSiteGeneration(ctx);
            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: true } },
            ]);
        });

        it('clears the message of a launch phase in error when relaunching', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: STEPS,
                estimate: countStepsByType(STEPS),
            });
            await siteGeneration.transition(started, {
                status: 'error',
                phase: 'launch',
                position: 1,
                message: 'boom',
                detail: 'why',
            });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('running');
            expect(current?.message).toBeUndefined();
            expect(current?.detail).toBeUndefined();
        });

        it('ends a data add without step relaunched in its launch phase', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: false,
                steps: [],
            });
            await siteGeneration.transition(started, {
                status: 'error',
                phase: 'launch',
                message: 'boom',
            });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
        });

        it.each(['model', 'settings'] as const)(
            'queues the model job again from the %s phase',
            async (phase) => {
                const generation = await startIn(phase, {
                    status: 'error',
                    message: 'download failed',
                });

                expect(await relaunchSiteGeneration(ctx)).toBe(true);

                const current = await siteGeneration.findCurrent();
                expect(current).toEqual(
                    expect.objectContaining({
                        status: 'running',
                        phase: 'model',
                    }),
                );
                expect(
                    await siteGeneration.findOne({ _id: generation._id }),
                ).not.toHaveProperty('message');
                expect(current?.modelJobId).toEqual(expect.any(String));
                expect(current?.modelJobId).not.toBe('model-job');
                expect(mockWorkerQueue.add).toHaveBeenCalledWith(
                    MODEL_IMPORTER,
                    {
                        jobType: MODEL_IMPORTER,
                        tenant: 'lodex_test',
                        runId: generation.runId,
                    },
                    { jobId: current?.modelJobId, lifo: false },
                );
                expect(ctx.dataset.drop).not.toHaveBeenCalled();
                expect(queued()).toEqual([]);
            },
        );

        it('returns false when the generation is not in error', async () => {
            await start(STEPS);

            expect(await relaunchSiteGeneration(ctx)).toBe(false);
            expect(queued()).toEqual([]);
        });
    });

    describe('refusedDuringSiteGeneration', () => {
        const handler = jest.fn(async (handlerCtx: any, id: string) => {
            handlerCtx.status = 200;
            handlerCtx.body = { id };
        });

        it.each(['running', 'error', 'stopping'] as const)(
            'refuses a launch by hand while the generation is %s',
            async (status) => {
                const generation = await start(STEPS);
                await siteGeneration.transition(generation, { status });
                const handlerCtx: any = { siteGeneration };

                await refusedDuringSiteGeneration(handler)(handlerCtx, 'e1');

                expect(handler).not.toHaveBeenCalled();
                expect(handlerCtx.status).toBe(409);
                expect(handlerCtx.body).toEqual({
                    error: 'site_generation_in_progress',
                });
            },
        );

        it.each([
            ['without a generation', undefined],
            ['once the generation is done', 'done'],
            ['once the generation is stopped', 'stopped'],
        ] as const)(
            'lets a launch by hand through %s',
            async (_name, status) => {
                if (status) {
                    const generation = await start(STEPS);
                    await siteGeneration.transition(generation, { status });
                }
                const handlerCtx: any = { siteGeneration };

                await refusedDuringSiteGeneration(handler)(handlerCtx, 'e1');

                expect(handler).toHaveBeenCalledWith(handlerCtx, 'e1');
                expect(handlerCtx.body).toEqual({ id: 'e1' });
            },
        );
    });

    describe('getSiteGenerationView', () => {
        it('returns null without a generation', async () => {
            expect(await getSiteGenerationView(ctx)).toBeNull();
        });

        it('returns the state of each step', async () => {
            const generation = await start([
                ...STEPS,
                step('deleted', 'enrichment', 1),
            ]);
            await siteGeneration.transition(generation, {
                status: 'error',
                position: 3,
                steps: [...STEPS, step('deleted', 'enrichment', 1)].map(
                    (s) => ({
                        ...s,
                        jobId:
                            s.position <= 3 && s.name !== 'xml'
                                ? 'job-1'
                                : undefined,
                    }),
                ),
            });
            setStatus('clusterRameau', TaskStatus.FINISHED, { jobId: 'job-1' });
            setStatus('resume', TaskStatus.IN_PROGRESS, { jobId: 'job-1' });
            setStatus('resumeFr', TaskStatus.ERROR, {
                message: 'no answer',
                jobId: 'job-1',
            });

            expect(await getSiteGenerationView(ctx)).toEqual({
                runId: expect.any(String),
                kind: 'wizard',
                status: 'error',
                phase: 'launch',
                launch: {
                    enrichment: { done: 1, total: 3, error: 0 },
                    precomputed: { done: 1, total: 2, error: 1 },
                },
                steps: [
                    {
                        name: 'clusterRameau',
                        type: 'precomputed',
                        position: 1,
                        state: 'done',
                    },
                    {
                        name: 'xml',
                        type: 'enrichment',
                        position: 2,
                        state: 'waiting',
                    },
                    {
                        name: 'resume',
                        type: 'enrichment',
                        position: 3,
                        state: 'running',
                    },
                    {
                        name: 'resumeFr',
                        type: 'precomputed',
                        position: 3,
                        state: 'error',
                        message: 'no answer',
                    },
                    {
                        name: 'deleted',
                        type: 'enrichment',
                        position: 1,
                        state: 'done',
                    },
                ],
            });
        });

        it('reads a generation without phase as in its launch phase', async () => {
            await start(STEPS);
            await siteGeneration.updateOne({}, { $unset: { phase: '' } });

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({ phase: 'launch' }),
            );
        });

        it('has no launch counters for a data add without step', async () => {
            await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'job',
                autoPublish: false,
                steps: [],
            });

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({ kind: 'addData', launch: null }),
            );
        });

        it('gives the model of a data add, without settings', async () => {
            await siteGeneration.startDataAdd({
                modelId: 'hal2lodex',
                importJobId: 'job',
                autoPublish: false,
                steps: [],
            });

            const view = await getSiteGenerationView(ctx);
            expect(view).toEqual(
                expect.objectContaining({
                    kind: 'addData',
                    modelId: 'hal2lodex',
                }),
            );
            expect(view).not.toHaveProperty('settings');
        });

        it('estimates the counters of a data add with steps', async () => {
            await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'job',
                autoPublish: false,
                steps: STEPS,
                estimate: countStepsByType(STEPS),
            });

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({
                    kind: 'addData',
                    launch: {
                        enrichment: {
                            done: 0,
                            total: STEPS.filter((s) => s.type === 'enrichment')
                                .length,
                            error: 0,
                        },
                        precomputed: {
                            done: 0,
                            total: STEPS.filter((s) => s.type === 'precomputed')
                                .length,
                            error: 0,
                        },
                    },
                }),
            );
        });

        it('shows the planned launch steps, waiting, before the launch phase', async () => {
            const started = await siteGeneration.startWizard({
                choice: { modelId: 'model' },
                importJobId: 'import-job',
                estimate: { enrichment: 1, precomputed: 1 },
                plannedSteps: [
                    { name: 'xml', type: 'enrichment', position: 2 },
                    { name: 'cluster', type: 'precomputed', position: 1 },
                ],
            });
            await siteGeneration.transition(started, {
                phase: 'model',
                modelJobId: 'model-job',
            });

            expect((await getSiteGenerationView(ctx))?.steps).toEqual([
                {
                    name: 'xml',
                    type: 'enrichment',
                    position: 2,
                    state: 'waiting',
                },
                {
                    name: 'cluster',
                    type: 'precomputed',
                    position: 1,
                    state: 'waiting',
                },
            ]);
        });

        it('shows the steps of the site, not the planned ones, in the launch phase', async () => {
            const started = await siteGeneration.startWizard({
                choice: { modelId: 'model' },
                importJobId: 'import-job',
                plannedSteps: [
                    { name: 'gone', type: 'enrichment', position: 1 },
                ],
            });
            await siteGeneration.transition(started, {
                phase: 'launch',
                modelJobId: 'model-job',
                steps: STEPS,
            });

            expect(
                (await getSiteGenerationView(ctx))?.steps.map(
                    ({ name }) => name,
                ),
            ).toEqual(STEPS.map(({ name }) => name));
        });

        it('estimates the counters before the launch phase', async () => {
            await startIn('model', {
                importedLines: 12,
                choice: {
                    modelId: 'model',
                    siteName: 'My site',
                },
            });

            expect(await getSiteGenerationView(ctx)).toEqual({
                runId: expect.any(String),
                kind: 'wizard',
                status: 'running',
                phase: 'model',
                modelId: 'model',
                importedLines: 12,
                settings: { siteName: true, siteDescription: false },
                launch: {
                    enrichment: { done: 0, total: 2, error: 0 },
                    precomputed: { done: 0, total: 1, error: 0 },
                },
                steps: [],
            });
        });

        it('has no counters without steps nor estimate', async () => {
            const started = await siteGeneration.startWizard({});

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({ phase: 'data', launch: null }),
            );
            await siteGeneration.transition(started, { phase: 'launch' });
            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({ phase: 'launch', launch: null }),
            );
        });

        it('exposes the message and the theme not found', async () => {
            await startIn('settings', {
                status: 'error',
                message: 'boom',
                themeNotFound: 'dark',
            });

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({
                    message: 'boom',
                    themeNotFound: 'dark',
                }),
            );
        });

        it('counts the steps of the launch phase', async () => {
            const enrichments = [
                step('xml', 'enrichment', 1),
                step('resume', 'enrichment', 1),
            ];
            const generation = await start(enrichments);
            await siteGeneration.transition(generation, {
                estimate: { enrichment: 5, precomputed: 5 },
                steps: enrichments.map((s) => ({ ...s, jobId: 'job-1' })),
            });
            setStatus('xml', TaskStatus.FINISHED, { jobId: 'job-1' });
            setStatus('resume', TaskStatus.ERROR, { jobId: 'job-1' });

            expect((await getSiteGenerationView(ctx))?.launch).toEqual({
                enrichment: { done: 1, total: 2, error: 1 },
                precomputed: { done: 0, total: 0, error: 0 },
            });
        });

        it('tells which steps are relaunched, and why their last run failed', async () => {
            const generation = await start(STEPS);
            await siteGeneration.transition(generation, {
                steps: STEPS.map((s) =>
                    s.position === 1 ? { ...s, jobId: 'job-1' } : s,
                ),
            });
            setStatus('clusterRameau', TaskStatus.ERROR, {
                message: 'boom',
                jobId: 'job-1',
            });

            await advanceSiteGeneration(ctx);

            const view = await getSiteGenerationView(ctx);
            expect(view?.steps[0]).toEqual({
                name: 'clusterRameau',
                type: 'precomputed',
                position: 1,
                state: 'running',
                retry: {
                    attempt: 1,
                    max: SITE_GENERATION_MAX_RELAUNCHES,
                    message: 'boom',
                },
            });

            setStatus('clusterRameau', TaskStatus.FINISHED);
            expect(
                (await getSiteGenerationView(ctx))?.steps[0],
            ).not.toHaveProperty('retry');
        });

        it('reads the targets in one query per type', async () => {
            await start(STEPS);

            await getSiteGenerationView(ctx);

            expect(precomputed.findStatesByIds).toHaveBeenCalledTimes(1);
            expect(precomputed.findStatesByIds).toHaveBeenCalledWith([
                'clusterRameau-id',
                'resumeFr-id',
            ]);
            expect(enrichment.findStatesByIds).toHaveBeenCalledTimes(1);
            expect(enrichment.findStatesByIds).toHaveBeenCalledWith([
                'xml-id',
                'resume-id',
            ]);
            expect(precomputed.findOneById).not.toHaveBeenCalled();
            expect(enrichment.findOneById).not.toHaveBeenCalled();
        });
    });
    describe('publication at the end', () => {
        const ONE_STEP = [step('clusterRameau', 'precomputed', 1)];

        beforeEach(() => {
            jest.mocked(queuePublisher).mockResolvedValue({} as never);
        });

        const runToTheEnd = async () => {
            await start(ONE_STEP, { autoPublish: true });
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);
        };

        const mockJob = (state: string, failedReason?: string) =>
            jest
                .mocked(getJobState)
                .mockResolvedValue({ state, failedReason } as never);

        it('publishes once every step is done', async () => {
            await runToTheEnd();

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('publishing');
            expect(queuePublisher).toHaveBeenCalledWith(
                'lodex_test',
                current?.publishJobId,
            );
        });

        it('publishes a data add without step when autoPublish is set', async () => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish: true,
                steps: [],
            });
            await siteGeneration.transition(started, { phase: 'launch' });

            await advanceSiteGeneration(ctx);

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('publishing');
            expect(queuePublisher).toHaveBeenCalledWith(
                'lodex_test',
                current?.publishJobId,
            );
        });

        it.each([
            [true, 'publishing'],
            [false, 'done'],
        ])(
            'ends a launch without steps at once (autoPublish %s)',
            async (autoPublish, status) => {
                await start([], { autoPublish });

                await advanceSiteGeneration(ctx);

                expect((await siteGeneration.findCurrent())?.status).toBe(
                    status,
                );
            },
        );

        it('does not publish without autoPublish', async () => {
            await start(ONE_STEP);
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
            expect(queuePublisher).not.toHaveBeenCalled();
        });

        it('waits for the publisher job, then ends as done', async () => {
            await runToTheEnd();
            mockJob('active');
            await advanceSiteGeneration(ctx);
            expect((await siteGeneration.findCurrent())?.status).toBe(
                'publishing',
            );

            mockJob('completed');
            await advanceSiteGeneration(ctx);
            expect((await siteGeneration.findCurrent())?.status).toBe('done');
        });

        it('goes to error with the reason of a failed publication', async () => {
            await runToTheEnd();
            mockJob('failed', 'boom');

            await advanceSiteGeneration(ctx);

            expect(await getSiteGenerationView(ctx)).toEqual(
                expect.objectContaining({
                    status: 'error',
                    publication: { state: 'error', message: 'boom' },
                }),
            );
        });

        it('follows the publication that replaced its vanished job', async () => {
            await runToTheEnd();
            jest.mocked(getJobState).mockResolvedValue(null);
            const later = new Date(Date.now() + 2 * 60_000);

            jest.mocked(getPublisherJobStateSince).mockResolvedValueOnce({
                state: 'active',
                failedReason: undefined,
            });
            await advanceSiteGeneration(ctx, later);
            const publishing = await siteGeneration.findCurrent();
            expect(publishing?.status).toBe('publishing');
            expect(getPublisherJobStateSince).toHaveBeenLastCalledWith(
                ctx.tenant,
                publishing?.updatedAt,
            );

            jest.mocked(getPublisherJobStateSince).mockResolvedValueOnce({
                state: 'completed',
                failedReason: undefined,
            });
            await advanceSiteGeneration(ctx, later);
            expect((await siteGeneration.findCurrent())?.status).toBe('done');
        });

        it('puts a vanished publisher job in error, to publish again', async () => {
            await runToTheEnd();
            jest.mocked(getJobState).mockResolvedValue(null);

            // past the grace period given to a job not queued yet
            await advanceSiteGeneration(ctx, new Date(Date.now() + 2 * 60_000));

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('error');
            expect(current?.publishError).toBe(PUBLICATION_LOST);
        });

        it('relaunches only the publication when it failed', async () => {
            await runToTheEnd();
            const failedJobId = (await siteGeneration.findCurrent())
                ?.publishJobId;
            mockJob('failed', 'boom');
            await advanceSiteGeneration(ctx);
            jest.mocked(queuePrecomputed).mockClear();

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('publishing');
            expect(current?.publishJobId).not.toBe(failedJobId);
            expect(queuePublisher).toHaveBeenCalledTimes(2);
            expect(queuePrecomputed).not.toHaveBeenCalled();
        });

        // Cancelling the job of the losing pass would hit any publisher job
        // (the winner's included): the losing pass must queue none
        it('queues a single publisher job when two passes end the launch', async () => {
            await start(ONE_STEP, { autoPublish: true });
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            const stale = await siteGeneration.findCurrent();

            await advanceSiteGeneration(ctx);
            jest.spyOn(siteGeneration, 'findCurrent').mockResolvedValueOnce(
                stale,
            );
            await advanceSiteGeneration(ctx);

            expect(queuePublisher).toHaveBeenCalledTimes(1);
            expect(cancelPublisherJob).not.toHaveBeenCalled();
            expect(queuePublisher).toHaveBeenCalledWith(
                'lodex_test',
                (await siteGeneration.findCurrent())?.publishJobId,
            );
        });

        it('waits for a publisher job not queued yet', async () => {
            await runToTheEnd();
            jest.mocked(getJobState).mockResolvedValue(null);

            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'publishing',
            );
        });

        it('puts the publication in error when its job cannot be queued', async () => {
            jest.mocked(queuePublisher).mockRejectedValue(
                new Error('redis down'),
            );

            await expect(runToTheEnd()).rejects.toThrow('redis down');

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('error');
            expect(current?.publishError).toBe('redis down');
        });

        it('ends in error without a resource title, without queuing', async () => {
            jest.mocked(ctx.field.findResourceTitle).mockResolvedValue(null);

            await expect(runToTheEnd()).rejects.toThrow(
                RESOURCE_TITLE_REQUIRED,
            );

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('error');
            expect(current?.publishError).toBe(RESOURCE_TITLE_REQUIRED);
            expect(queuePublisher).not.toHaveBeenCalled();

            // the sweep does not publish again on its own
            await advanceSiteGeneration(ctx);
            expect((await siteGeneration.findCurrent())?.status).toBe('error');
            expect(queuePublisher).not.toHaveBeenCalled();
        });

        it('answers the failure of a relaunched publication that cannot be queued', async () => {
            await runToTheEnd();
            mockJob('failed', 'boom');
            await advanceSiteGeneration(ctx);
            jest.mocked(queuePublisher).mockRejectedValueOnce(
                new Error('redis down'),
            );

            await expect(relaunchSiteGeneration(ctx)).rejects.toThrow(
                'redis down',
            );

            expect((await siteGeneration.findCurrent())?.publishError).toBe(
                'redis down',
            );
        });

        // « Arrêter » there finds no job to cancel yet
        it('cancels its publisher job when stopped before the job is queued', async () => {
            jest.mocked(queuePublisher).mockImplementationOnce(async () => {
                await stopSiteGeneration(ctx);
                return {} as never;
            });

            await runToTheEnd();

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('stopped');
            // the stop's own try, then the publication's once its job is in
            expect(cancelPublisherJob).toHaveBeenCalledTimes(2);
            expect(cancelPublisherJob).toHaveBeenLastCalledWith(
                ctx,
                current?.publishJobId,
            );
        });

        it('stops a publication and cancels its job', async () => {
            await runToTheEnd();
            const { publishJobId } = (await siteGeneration.findCurrent())!;

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
            expect(cancelPublisherJob).toHaveBeenCalledWith(ctx, publishJobId);
        });

        it('still stops when the publisher job cannot be cancelled', async () => {
            await runToTheEnd();
            (cancelPublisherJob as jest.Mock).mockRejectedValueOnce(
                new Error('redis down'),
            );

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
        });

        it('does not cancel any publisher job when stopping a running generation', async () => {
            await start(ONE_STEP, { autoPublish: true });

            await stopSiteGeneration(ctx);

            expect(cancelPublisherJob).not.toHaveBeenCalled();
        });

        it('shows the publication only with autoPublish', async () => {
            await start(ONE_STEP, { autoPublish: true });
            expect((await getSiteGenerationView(ctx))?.publication).toEqual({
                state: 'waiting',
            });

            await start(ONE_STEP);
            expect(
                (await getSiteGenerationView(ctx))?.publication,
            ).toBeUndefined();
        });
    });

    describe('AI search', () => {
        const AI_SEARCH_STEP: SiteGenerationStep = {
            ...step('Recherche IA', 'precomputed', 4),
            targetId: 'ai-search-id',
            role: 'aiSearch',
        };
        const WITH_AI_SEARCH = [STEPS[0], AI_SEARCH_STEP];

        const setAiSearchTarget = (target: Partial<Target>) => {
            precomputed.targets.set('ai-search-id', {
                ...precomputed.targets.get('ai-search-id'),
                _id: 'ai-search-id',
                ...target,
            });
        };

        beforeEach(() => {
            jest.mocked(queuePublisher).mockResolvedValue({} as never);
            // renamed by the admin since the generation created it
            setAiSearchTarget({ name: 'Recherche IA renommée', status: '' });
        });

        // the AI search step failed for good, the clusterRameau one is done
        const failAiSearchForGood = async (generation: SiteGeneration) => {
            await siteGeneration.transition(generation, {
                position: 4,
                steps: [
                    { ...STEPS[0], jobId: 'job-1' },
                    {
                        ...AI_SEARCH_STEP,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                ],
            });
            setStatus('clusterRameau', TaskStatus.FINISHED, { jobId: 'job-1' });
            setAiSearchTarget({
                status: TaskStatus.ERROR,
                jobId: 'job-ai',
                message: 'web service down',
            });
        };

        const startDataAdd = async (
            steps: SiteGenerationStep[],
            { autoPublish = false } = {},
        ) => {
            const started = await siteGeneration.startDataAdd({
                modelId: 'model',
                importJobId: 'import-job',
                autoPublish,
                steps,
            });
            return (await siteGeneration.transition(started, {
                phase: 'launch',
                position: 1,
            }))!;
        };

        const runToTheEnd = async () => {
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);
            setAiSearchTarget({ status: TaskStatus.FINISHED });
            await advanceSiteGeneration(ctx);
        };

        it.each([
            [true, 'publishing'],
            [false, 'done'],
        ])(
            'turns the AI search on with the current name of its precomputed at the end of a wizard (autoPublish %s)',
            async (autoPublish, status) => {
                await start(WITH_AI_SEARCH, { autoPublish });

                await runToTheEnd();

                expect(configTenant.aiSearch).toEqual({
                    enabled: true,
                    precomputedName: 'Recherche IA renommée',
                });
                expect(configTenant.front).toEqual({
                    menu: [
                        expect.objectContaining({ role: AI_SEARCH_MENU_ROLE }),
                    ],
                });
                expect((await siteGeneration.findCurrent())?.status).toBe(
                    status,
                );
            },
        );

        it('turns the AI search on before publishing the site', async () => {
            jest.mocked(queuePublisher).mockImplementation(async () => {
                expect(configTenant.aiSearch).toEqual(
                    expect.objectContaining({ enabled: true }),
                );
                return {} as never;
            });
            await start(WITH_AI_SEARCH, { autoPublish: true });

            await runToTheEnd();

            expect(queuePublisher).toHaveBeenCalled();
        });

        it.each([
            [true, 'publishing'],
            [false, 'done'],
        ])(
            'publishes the site of a wizard without its AI search when it fails for good (autoPublish %s)',
            async (autoPublish, status) => {
                await failAiSearchForGood(
                    await start(WITH_AI_SEARCH, { autoPublish }),
                );

                await advanceSiteGeneration(ctx);

                const current = await siteGeneration.findCurrent();
                expect(current?.status).toBe(status);
                expect(current?.aiSearchError).toBe('web service down');
                expect(queuePublisher).toHaveBeenCalledTimes(
                    autoPublish ? 1 : 0,
                );
                expect(queued()).toEqual([]);
                expect(configTenantCollection.update).not.toHaveBeenCalled();
            },
        );

        it('turns off the AI search of a data add when it fails for good', async () => {
            configTenant.aiSearch = {
                enabled: true,
                precomputedName: 'Recherche IA renommée',
            };
            await failAiSearchForGood(await startDataAdd(WITH_AI_SEARCH));

            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
            expect(configTenant.aiSearch).toEqual({
                enabled: false,
                precomputedName: 'Recherche IA renommée',
            });
        });

        it('leaves the AI search of a data add as it is when it succeeds', async () => {
            configTenant.aiSearch = {
                enabled: true,
                precomputedName: 'Recherche IA renommée',
            };
            await startDataAdd(WITH_AI_SEARCH);

            await runToTheEnd();

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
            expect(configTenantCollection.update).not.toHaveBeenCalled();
        });

        it('runs the next steps when the AI search placed first fails for good', async () => {
            const FIRST = { ...AI_SEARCH_STEP, position: 1 };
            const generation = await start([FIRST, STEPS[1]], {
                autoPublish: true,
            });
            await siteGeneration.transition(generation, {
                steps: [
                    {
                        ...FIRST,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                    STEPS[1],
                ],
            });
            setAiSearchTarget({
                status: TaskStatus.ERROR,
                jobId: 'job-ai',
                message: 'web service down',
            });

            await advanceSiteGeneration(ctx);

            let current = await siteGeneration.findCurrent();
            expect(current).toMatchObject({
                status: 'running',
                position: 2,
                aiSearchError: 'web service down',
            });
            expect(
                jest.mocked(queueEnrichment).mock.calls.map(([, id]) => id),
            ).toEqual(['xml-id']);
            expect(queuePublisher).not.toHaveBeenCalled();

            setStatus('xml', TaskStatus.FINISHED);
            await advanceSiteGeneration(ctx);

            current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('publishing');
            expect(queuePublisher).toHaveBeenCalledTimes(1);
            expect(configTenantCollection.update).not.toHaveBeenCalled();
        });

        it('waits for the steps sharing its position when the AI search fails for good', async () => {
            const SHARED = { ...STEPS[0], position: 4 };
            const generation = await start([SHARED, AI_SEARCH_STEP], {
                autoPublish: true,
            });
            await siteGeneration.transition(generation, {
                steps: [
                    { ...SHARED, jobId: 'job-1' },
                    {
                        ...AI_SEARCH_STEP,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                ],
            });
            setStatus('clusterRameau', TaskStatus.IN_PROGRESS, {
                jobId: 'job-1',
            });
            setAiSearchTarget({ status: TaskStatus.ERROR, jobId: 'job-ai' });

            await advanceSiteGeneration(ctx);

            let current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('running');
            expect(current?.aiSearchError).toBe('');
            expect(queuePublisher).not.toHaveBeenCalled();
            // the AI search is not relaunched again
            expect(queued()).toEqual([]);

            setStatus('clusterRameau', TaskStatus.FINISHED, { jobId: 'job-1' });
            await advanceSiteGeneration(ctx);

            current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('publishing');
            expect(queuePublisher).toHaveBeenCalledTimes(1);
        });

        it('still puts the generation in error when another step fails for good', async () => {
            const generation = await start([
                { ...STEPS[0], position: 4 },
                AI_SEARCH_STEP,
            ]);
            await siteGeneration.transition(generation, {
                position: 4,
                steps: [
                    {
                        ...STEPS[0],
                        position: 4,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-1',
                    },
                    {
                        ...AI_SEARCH_STEP,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                ],
            });
            setStatus('clusterRameau', TaskStatus.ERROR, { jobId: 'job-1' });
            setAiSearchTarget({ status: TaskStatus.ERROR, jobId: 'job-ai' });

            await advanceSiteGeneration(ctx);

            const current = await siteGeneration.findCurrent();
            expect(current?.status).toBe('error');
            expect(current?.aiSearchError).toBeUndefined();
            expect(configTenantCollection.update).not.toHaveBeenCalled();
        });

        it('does not turn the AI search on when stopped during its step', async () => {
            await start(WITH_AI_SEARCH, { autoPublish: true });
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);

            expect(await stopSiteGeneration(ctx)).toBe(true);
            setAiSearchTarget({ status: TaskStatus.FINISHED });
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
            expect(configTenantCollection.update).not.toHaveBeenCalled();
            expect(queuePublisher).not.toHaveBeenCalled();
        });

        it('turns off the AI search of a data add stopped during its step', async () => {
            configTenant.aiSearch = {
                enabled: true,
                precomputedName: 'Recherche IA renommée',
            };
            await startDataAdd(WITH_AI_SEARCH);
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);
            setAiSearchTarget({ status: TaskStatus.IN_PROGRESS });

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.status).toBe(
                'stopped',
            );
            expect(configTenant.aiSearch).toEqual({
                enabled: false,
                precomputedName: 'Recherche IA renommée',
            });
        });

        it('leaves the AI search of a data add stopped before its step as it is', async () => {
            configTenant.aiSearch = {
                enabled: true,
                precomputedName: 'Recherche IA renommée',
            };
            await startDataAdd(WITH_AI_SEARCH);
            await advanceSiteGeneration(ctx);

            expect(await stopSiteGeneration(ctx)).toBe(true);

            expect(configTenantCollection.update).not.toHaveBeenCalled();
        });

        // the last step is done: the pass ending the generation reads the
        // precomputed of the AI search, then turns the AI search on
        const finishAllButTheEnd = async (autoPublish: boolean) => {
            await start(WITH_AI_SEARCH, { autoPublish });
            await advanceSiteGeneration(ctx);
            finishPosition(1);
            await advanceSiteGeneration(ctx);
            setAiSearchTarget({ status: TaskStatus.FINISHED });
        };

        it.each([true, false])(
            'does not turn the AI search on when stopped just before (autoPublish %s)',
            async (autoPublish) => {
                await finishAllButTheEnd(autoPublish);
                const findOneById =
                    precomputed.findOneById.getMockImplementation()!;
                precomputed.findOneById.mockImplementationOnce(async (id) => {
                    await stopSiteGeneration(ctx);
                    return findOneById(id);
                });

                await advanceSiteGeneration(ctx);

                expect((await siteGeneration.findCurrent())?.status).toBe(
                    'stopped',
                );
                expect(configTenantCollection.update).not.toHaveBeenCalled();
                expect(queuePublisher).not.toHaveBeenCalled();
            },
        );

        it.each([true, false])(
            'keeps the AI search on when stopped while turning it on (autoPublish %s)',
            async (autoPublish) => {
                await finishAllButTheEnd(autoPublish);
                configTenantCollection.update.mockImplementationOnce(
                    async (_id, data) => {
                        configTenant = data;
                        await stopSiteGeneration(ctx);
                    },
                );

                await advanceSiteGeneration(ctx);

                expect((await siteGeneration.findCurrent())?.status).toBe(
                    'stopped',
                );
                // its index is complete: it works once the site is published
                expect(configTenant.aiSearch).toEqual({
                    enabled: true,
                    precomputedName: 'Recherche IA renommée',
                });
                expect(queuePublisher).not.toHaveBeenCalled();
            },
        );

        it('turns the AI search on when « Réessayer » runs it again and it succeeds', async () => {
            const SHARED = { ...STEPS[0], position: 4 };
            const generation = await start([SHARED, AI_SEARCH_STEP]);
            await siteGeneration.transition(generation, {
                position: 4,
                status: 'error',
                aiSearchError: 'web service down',
                steps: [
                    {
                        ...SHARED,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-1',
                    },
                    {
                        ...AI_SEARCH_STEP,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                ],
            });
            setStatus('clusterRameau', TaskStatus.ERROR, { jobId: 'job-1' });
            setAiSearchTarget({ status: TaskStatus.ERROR, jobId: 'job-ai' });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            const relaunched = await siteGeneration.findCurrent();
            expect(relaunched?.status).toBe('running');
            expect(relaunched?.aiSearchError).toBeUndefined();
            expect(queued().map(({ id }) => id)).toEqual(
                expect.arrayContaining(['clusterRameau-id', 'ai-search-id']),
            );

            setStatus('clusterRameau', TaskStatus.FINISHED, {
                jobId: relaunched!.steps[0].jobId,
            });
            setAiSearchTarget({
                status: TaskStatus.FINISHED,
                jobId: relaunched!.steps[1].jobId,
            });
            await advanceSiteGeneration(ctx);

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
            expect(configTenant.aiSearch).toEqual({
                enabled: true,
                precomputedName: 'Recherche IA renommée',
            });
        });

        it('keeps the failure of an AI search that « Réessayer » does not run again', async () => {
            const generation = await start([
                AI_SEARCH_STEP,
                { ...STEPS[0], position: 5 },
            ]);
            await siteGeneration.transition(generation, {
                position: 5,
                status: 'error',
                aiSearchError: 'web service down',
                steps: [
                    {
                        ...AI_SEARCH_STEP,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-ai',
                    },
                    {
                        ...STEPS[0],
                        position: 5,
                        attempts: SITE_GENERATION_MAX_RELAUNCHES,
                        jobId: 'job-1',
                    },
                ],
            });
            setStatus('clusterRameau', TaskStatus.ERROR, { jobId: 'job-1' });
            setAiSearchTarget({ status: TaskStatus.ERROR, jobId: 'job-ai' });

            expect(await relaunchSiteGeneration(ctx)).toBe(true);

            expect((await siteGeneration.findCurrent())?.aiSearchError).toBe(
                'web service down',
            );
            expect(queued()).toEqual([
                { id: 'clusterRameau-id', options: { relaunch: true } },
            ]);
        });

        it('still ends the generation when the AI search cannot be turned on', async () => {
            configTenantCollection.findLast.mockRejectedValueOnce(
                new Error('mongo down'),
            );
            await start(WITH_AI_SEARCH);

            await runToTheEnd();

            expect((await siteGeneration.findCurrent())?.status).toBe('done');
        });

        it('shows the role of the AI search step and why it failed', async () => {
            await failAiSearchForGood(await start(WITH_AI_SEARCH));
            await advanceSiteGeneration(ctx);

            const view = await getSiteGenerationView(ctx);

            expect(view?.steps).toEqual([
                expect.not.objectContaining({ role: expect.anything() }),
                expect.objectContaining({
                    name: 'Recherche IA',
                    role: 'aiSearch',
                }),
            ]);
            expect(view?.aiSearchFailure).toEqual({
                precomputedName: 'Recherche IA renommée',
                message: 'web service down',
            });
        });

        it('names the failed AI search after its step once its precomputed is deleted', async () => {
            await failAiSearchForGood(await start(WITH_AI_SEARCH));
            await advanceSiteGeneration(ctx);
            precomputed.targets.delete('ai-search-id');

            expect((await getSiteGenerationView(ctx))?.aiSearchFailure).toEqual(
                {
                    precomputedName: 'Recherche IA',
                    message: 'web service down',
                },
            );
        });

        it('has no AI search failure while the AI search has not failed', async () => {
            await start(WITH_AI_SEARCH);

            expect(
                (await getSiteGenerationView(ctx))?.aiSearchFailure,
            ).toBeUndefined();
        });
    });

    describe('claimSiteGeneration', () => {
        const now = new Date();
        const ago = (ms: number) => new Date(now.getTime() - ms);
        const setOwner = (owner: string | null, ownerSeenAt?: Date) =>
            siteGeneration.updateOne(
                {},
                owner
                    ? { $set: { owner, ownerSeenAt } }
                    : { $unset: { owner: '', ownerSeenAt: '' } },
            );

        it('drives its own generation, whatever its last heartbeat', async () => {
            await siteGeneration.startWizard({});
            const seen = ago(SITE_GENERATION_OWNER_TIMEOUT + 1);
            await setOwner(SITE_GENERATION_OWNER, seen);
            expect(await claimSiteGeneration(ctx, now)).toBe(true);
            expect((await siteGeneration.findCurrent())?.ownerSeenAt).toEqual(
                seen,
            );
        });

        it('leaves alone the generation of another instance still running', async () => {
            await siteGeneration.startWizard({});
            await setOwner('other', ago(SITE_GENERATION_OWNER_TIMEOUT - 1));
            expect(await claimSiteGeneration(ctx, now)).toBe(false);
            expect((await siteGeneration.findCurrent())?.owner).toBe('other');
        });

        it('takes over the generation of an instance gone silent', async () => {
            const started = await siteGeneration.startWizard({});
            await setOwner('other', ago(SITE_GENERATION_OWNER_TIMEOUT + 1));
            expect(await claimSiteGeneration(ctx, now)).toBe(true);
            const current = await siteGeneration.findCurrent();
            expect(current?.owner).toBe(SITE_GENERATION_OWNER);
            expect(current?.ownerSeenAt!.getTime()).toBeGreaterThanOrEqual(
                now.getTime(),
            );
            // not a transition: nothing moves for the browsers
            expect(current?.version).toBe(started.version);
            expect(current?.updatedAt).toEqual(started.updatedAt);
        });

        it('loses a takeover to an instance that wrote the generation meanwhile', async () => {
            await siteGeneration.startWizard({});
            await setOwner('other', ago(SITE_GENERATION_OWNER_TIMEOUT + 1));
            const stale = await siteGeneration.findCurrent();
            // the owner shows it still runs between the read and the claim
            await setOwner('other', now);
            jest.spyOn(siteGeneration, 'findCurrent').mockResolvedValueOnce(
                stale,
            );
            expect(await claimSiteGeneration(ctx, now)).toBe(false);
            expect((await siteGeneration.findCurrent())?.owner).toBe('other');
        });

        it('takes a generation written before owners were stored', async () => {
            await siteGeneration.startWizard({});
            await setOwner(null);
            expect(await claimSiteGeneration(ctx, now)).toBe(true);
            expect((await siteGeneration.findCurrent())?.owner).toBe(
                SITE_GENERATION_OWNER,
            );
        });

        it('does not write an ended generation', async () => {
            const started = await siteGeneration.startWizard({});
            const done = await siteGeneration.transition(started, {
                status: 'done',
            });
            await setOwner('other', now);
            expect(await claimSiteGeneration(ctx, now)).toBe(true);
            expect((await siteGeneration.findCurrent())?.owner).toBe('other');
            expect(done).not.toBeNull();
        });

        it('is taken back by « Arrêter » on this instance', async () => {
            await siteGeneration.startWizard({});
            await setOwner('other', now);
            expect(await stopSiteGeneration(ctx)).toBe(true);
            expect(await siteGeneration.findCurrent()).toMatchObject({
                status: 'stopped',
                owner: SITE_GENERATION_OWNER,
            });
        });
    });
});
