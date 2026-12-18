import {
    type ModelLaunchStep,
    type ModelLaunchStepType,
    type SiteInfo,
} from './models/modelCatalog';

// publishing: every step is done, the site is being published (autoPublish)
export type SiteGenerationStatus =
    | 'running'
    | 'publishing'
    | 'error'
    | 'stopping'
    | 'done'
    | 'stopped';

// The statuses of a generation not over yet: the progress dialog shows it
export const ACTIVE_SITE_GENERATION_STATUSES: readonly SiteGenerationStatus[] =
    ['running', 'publishing', 'error', 'stopping'];

export const isSiteGenerationActive = (
    status?: SiteGenerationStatus,
): boolean => !!status && ACTIVE_SITE_GENERATION_STATUSES.includes(status);

export type SiteGenerationPhase = 'data' | 'model' | 'settings' | 'launch';

// wizard: the site is generated from a model; addData: data added to a
// published site
export type SiteGenerationKind = 'wizard' | 'addData';

export type SiteDataAddChoice = { relaunch: boolean; autoPublish: boolean };

export type SiteWizardChoice = { modelId: string } & SiteInfo;

export type SiteGenerationCounter = {
    done: number;
    total: number;
    error: number;
};

export type SiteGenerationStepState = 'waiting' | 'running' | 'done' | 'error';

// aiSearch: the precomputed of the AI search, enabled once the steps are done
export type LaunchStepRole = 'aiSearch';

export type PlannedLaunchStep = ModelLaunchStep & { role?: LaunchStepRole };

export type SiteGenerationStepView = {
    name: string;
    type: ModelLaunchStepType;
    position: number;
    state: SiteGenerationStepState;
    role?: LaunchStepRole;
    message?: string;
    // the automatic relaunch running now (attempt out of max), and why the
    // previous run failed
    retry?: { attempt: number; max: number; message?: string };
};

export type SiteGenerationView = {
    // one per generation: the document of the tenant is reused by the next.
    // Absent from the views of an upload, built before the server has one
    runId?: string;
    // absent means 'wizard'
    kind?: SiteGenerationKind;
    status: SiteGenerationStatus;
    phase: SiteGenerationPhase;
    steps: SiteGenerationStepView[];
    modelId?: string;
    importedLines?: number;
    settings?: { siteName: boolean; siteDescription: boolean };
    launch: {
        enrichment: SiteGenerationCounter;
        precomputed: SiteGenerationCounter;
    } | null;
    message?: string;
    // the technical error behind the message, shown on demand
    detail?: string;
    themeNotFound?: string;
    // the AI search step failed: the site is still generated without it
    aiSearchFailure?: { precomputedName: string; message?: string };
    // only when the site is published at the end of the generation
    publication?: Pick<SiteGenerationStepView, 'state' | 'message'>;
};

// The catalog model the site was generated from
export type SiteModelView = {
    modelId: string;
};

// How many enrichments and precomputations a relaunch would run, and which
export type SiteModelLaunchView = {
    enrichment: number;
    precomputed: number;
    steps: PlannedLaunchStep[];
};

// The launch steps of the model to run: with the AI search, its step gets its
// role; without, it is left out. Undefined stays undefined: the steps are
// unknown until the launch
export const planLaunchOrder = (
    launchOrder: ModelLaunchStep[] | undefined,
    aiSearch: boolean,
): PlannedLaunchStep[] | undefined =>
    launchOrder?.flatMap(({ aiSearch: isAiSearch, ...step }) => {
        if (!isAiSearch) {
            return [step];
        }
        return aiSearch ? [{ ...step, role: 'aiSearch' as const }] : [];
    });

// The launch steps to come, before they run: waiting (the admin sorts them)
export const toWaitingLaunchSteps = (
    steps: PlannedLaunchStep[],
): SiteGenerationStepView[] =>
    steps.map(({ name, type, position, role }) => ({
        name,
        type,
        position,
        ...(role ? { role } : {}),
        state: 'waiting',
    }));
