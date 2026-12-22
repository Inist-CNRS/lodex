import {
    ACTIVE_SITE_GENERATION_STATUSES,
    type LaunchStepRole,
    type ModelLaunchStep,
    type ModelLaunchStepType,
    type SiteGenerationKind,
    type SiteGenerationPhase,
    type SiteGenerationStatus,
    type SiteWizardChoice,
} from '@lodex/common';
import { hostname } from 'node:os';
import { ObjectId, type Collection, type Db } from 'mongodb';
import { getCreatedCollection } from './utils';

// The instances of a site (one per version on ezmaster) share its database,
// not their Redis: only the instance whose queue holds the jobs of a
// generation can tell whether they still run. The one that last wrote the
// generation owns it (a restart keeps the name), until it goes silent (see
// claimSiteGeneration).
export const SITE_GENERATION_OWNER =
    process.env.EZMASTER_TECHNICAL_NAME || hostname();

// How far ahead the heartbeat sets updatedAt: the freeze of this process (long
// parsing, GC) that an older instance still sits out
export const SITE_GENERATION_HEARTBEAT_LEAD = 5 * 60_000;

// The owner shows its active generation still runs: a plain write, no version
// or movedAt change, no push to the browsers. It also sets updatedAt ahead: an
// instance older than the owners (16.23 and before) leaves alone a generation
// updated less than a minute ago, instead of finding its jobs lost in its own
// Redis. Once the owner stops, it acts again past the lead. A generation
// stored before movedAt gets it from updatedAt first, before it moves ahead.
export const heartbeatSiteGeneration = (db: Db) => {
    const now = Date.now();
    return db.collection<SiteGeneration>('siteGeneration').updateOne(
        {
            owner: SITE_GENERATION_OWNER,
            status: { $in: [...ACTIVE_SITE_GENERATION_STATUSES] },
        },
        [
            {
                $set: {
                    movedAt: { $ifNull: ['$movedAt', '$updatedAt'] },
                    ownerSeenAt: new Date(now),
                    updatedAt: new Date(now + SITE_GENERATION_HEARTBEAT_LEAD),
                },
            },
        ],
    );
};

// When the generation last moved (started or transitioned): updatedAt also
// moves on each heartbeat. A generation stored before movedAt has updatedAt.
export const lastMovedAt = (generation: SiteGeneration) =>
    generation.movedAt ?? generation.updatedAt;

export type SiteGenerationStep = {
    name: string;
    type: ModelLaunchStepType;
    targetId: string;
    position: number;
    // Automatic relaunches so far (the first run is not counted)
    attempts: number;
    // Why the run before the last automatic relaunch failed
    lastError?: string;
    // The jobId of the job queued for this step: the target's status belongs
    // to the step only when the target carries the same jobId
    jobId?: string;
    // the step the wizard adds for the AI search
    role?: LaunchStepRole;
};

export type SiteGeneration = {
    _id: ObjectId;
    runId: string;
    // absent = 'wizard'
    kind?: SiteGenerationKind;
    status: SiteGenerationStatus;
    phase: SiteGenerationPhase;
    position: number;
    steps: SiteGenerationStep[];
    choice?: SiteWizardChoice;
    // the catalog model of a data add (a wizard has it in its choice)
    modelId?: string;
    importJobId?: string;
    modelJobId?: string;
    importedLines?: number;
    message?: string;
    // the technical error behind the message, shown on demand
    detail?: string;
    themeNotFound?: string;
    estimate?: { enrichment: number; precomputed: number };
    // the launch order of the wizard's model, shown until the launch reads
    // the steps of the site
    plannedSteps?: ModelLaunchStep[];
    // publish the site once every step is done
    autoPublish: boolean;
    // the publisher job queued at the end, if any
    publishJobId?: string;
    // why that publication failed
    publishError?: string;
    // why the AI search could not be set up: the generation goes on without it
    aiSearchError?: string;
    // SITE_GENERATION_OWNER of the instance that last wrote it, and when it
    // last showed it still runs: neither moves updatedAt
    owner?: string;
    ownerSeenAt?: Date;
    version: number;
    createdAt: Date;
    // see lastMovedAt
    movedAt?: Date;
    updatedAt: Date;
};

export type SiteGenerationUpdate = Partial<
    Omit<
        SiteGeneration,
        | '_id'
        | 'runId'
        | 'version'
        | 'createdAt'
        | 'movedAt'
        | 'updatedAt'
        | 'owner'
        | 'ownerSeenAt'
    >
>;

export type SiteGenerationCollection = Collection<SiteGeneration> & {
    findCurrent: () => Promise<SiteGeneration | null>;
    startWizard: (
        wizard: Pick<
            SiteGeneration,
            'choice' | 'importJobId' | 'estimate' | 'plannedSteps'
        >,
    ) => Promise<SiteGeneration>;
    startDataAdd: (add: {
        modelId: string;
        importJobId: string;
        autoPublish: boolean;
        steps: SiteGenerationStep[];
        estimate?: SiteGeneration['estimate'];
    }) => Promise<SiteGeneration>;
    transition: (
        current: SiteGeneration,
        update: SiteGenerationUpdate,
        options?: { unset?: (keyof SiteGenerationUpdate)[] },
    ) => Promise<SiteGeneration | null>;
    // a user action (« Réessayer », « Arrêter ») moves the generation to the
    // instance it was taken on, whoever owned it
    takeOver: () => Promise<void>;
    // called after every write of the generation (see pushSiteGeneration)
    onChange?: () => void;
};

// A generation stored before the wizard phases had none: it was launching
const withDefaults = (
    generation: SiteGeneration | null,
): SiteGeneration | null =>
    generation && {
        ...generation,
        kind: generation.kind ?? 'wizard',
        phase: generation.phase ?? 'launch',
    };

export default async (db: Db): Promise<SiteGenerationCollection> => {
    const collection: Collection<SiteGeneration> = await getCreatedCollection(
        db,
        'siteGeneration',
    );

    const repository = collection as SiteGenerationCollection;

    repository.findCurrent = async () =>
        withDefaults(await collection.findOne({}));

    // A single atomic operation: the existing document keeps its _id
    // (an _id cannot be replaced), a missing one is created.
    const replaceCurrent = async (
        generation: Omit<SiteGeneration, '_id' | 'owner' | 'ownerSeenAt'>,
    ) => {
        const stored = await collection.findOneAndReplace(
            {},
            {
                ...generation,
                owner: SITE_GENERATION_OWNER,
                ownerSeenAt: new Date(),
            },
            {
                upsert: true,
                returnDocument: 'after',
            },
        );
        repository.onChange?.();
        return stored as SiteGeneration;
    };

    repository.startWizard = async ({
        choice,
        importJobId,
        estimate,
        plannedSteps,
    }) => {
        const now = new Date();
        return replaceCurrent({
            runId: new ObjectId().toHexString(),
            kind: 'wizard',
            status: 'running',
            version: 0,
            createdAt: now,
            movedAt: now,
            updatedAt: now,
            phase: 'data',
            position: 0,
            steps: [],
            choice,
            importJobId,
            estimate,
            ...(plannedSteps && { plannedSteps }),
            autoPublish: choice?.autoPublish === true,
        });
    };

    repository.startDataAdd = async ({
        modelId,
        importJobId,
        autoPublish,
        steps,
        estimate,
    }) => {
        const now = new Date();
        return replaceCurrent({
            runId: new ObjectId().toHexString(),
            kind: 'addData',
            status: 'running',
            version: 0,
            createdAt: now,
            movedAt: now,
            updatedAt: now,
            phase: 'data',
            position: 0,
            steps,
            modelId,
            importJobId,
            // without estimate, there is no launch step to show
            ...(estimate && { estimate }),
            autoPublish,
        });
    };

    repository.takeOver = async () => {
        await collection.updateOne(
            { owner: { $ne: SITE_GENERATION_OWNER } },
            {
                $set: { owner: SITE_GENERATION_OWNER, ownerSeenAt: new Date() },
            },
        );
    };

    // `unset` removes fields (an undefined value would be stored as null).
    // Refused once another instance owns the generation: the late write of an
    // instance that lost it must not take it back.
    repository.transition = async (current, update, { unset = [] } = {}) => {
        const now = new Date();
        const updated = withDefaults(
            await collection.findOneAndUpdate(
                {
                    _id: current._id,
                    runId: current.runId,
                    version: current.version,
                    $or: [
                        { owner: SITE_GENERATION_OWNER },
                        { owner: { $exists: false } },
                    ],
                },
                {
                    $set: {
                        ...update,
                        owner: SITE_GENERATION_OWNER,
                        ownerSeenAt: now,
                        movedAt: now,
                        updatedAt: now,
                    },
                    $inc: { version: 1 },
                    ...(unset.length && {
                        $unset: Object.fromEntries(
                            unset.map((field) => [field, '']),
                        ),
                    }),
                },
                { returnDocument: 'after' },
            ),
        );
        if (updated) {
            repository.onChange?.();
        }
        return updated;
    };

    return repository;
};
