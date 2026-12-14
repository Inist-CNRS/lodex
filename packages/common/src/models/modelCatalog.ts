import { default as z } from 'zod';
import { isEmpty } from '../lib/isEmpty';

export const MODEL_IMPORT_TYPES = ['file', 'url', 'text'] as const;
export type ModelImportType = (typeof MODEL_IMPORT_TYPES)[number];

export const MODEL_LAUNCH_STEP_TYPES = ['enrichment', 'precomputed'] as const;
export type ModelLaunchStepType = (typeof MODEL_LAUNCH_STEP_TYPES)[number];

// An empty value ('', [], null) behaves like a missing field
const emptyAsMissing = <T extends z.ZodTypeAny>(schema: T) =>
    z.preprocess(
        (value) => (isEmpty(value) ? undefined : value),
        schema.optional(),
    );

// Only absolute http(s) links: no javascript:, relative or other protocols
const httpLinkSchema = z.string().regex(/^https?:\/\//i);

const launchStepSchema = z.object({
    name: z.string().min(1),
    type: z.enum(MODEL_LAUNCH_STEP_TYPES),
    position: z.number().int().min(1),
    /** true: the precomputed of the AI search, launched only if asked */
    aiSearch: z.boolean().optional().catch(undefined),
});

type LaunchStep = z.infer<typeof launchStepSchema>;

// The AI search flag counts only as a boolean on a single precomputed step:
// otherwise it is dropped, so that a mistake hides the AI search, not the model
const keepValidAiSearchFlag = (steps: LaunchStep[]): LaunchStep[] => {
    const flagged = steps.filter((step) => step.aiSearch);
    const valid = flagged.length === 1 && flagged[0].type === 'precomputed';
    return steps.map(({ aiSearch, ...step }) =>
        valid && aiSearch ? { ...step, aiSearch } : step,
    );
};

const hasUniqueEnrichmentPositions = (
    steps: z.infer<typeof launchStepSchema>[],
) => {
    const positions = steps
        .filter((step) => step.type === 'enrichment')
        .map((step) => step.position);
    return new Set(positions).size === positions.length;
};

// Name and description (both required) are NOT stored here: they live in
// translations.tsv under mc_<id>_title / mc_<id>_description, like precomputers.
// Their presence (FR + EN) is enforced by getDisplayableModels via hasTranslation.
const modelSchema = z
    .object({
        id: z.string().min(1),
        url: httpLinkSchema,
        loader: z.string().min(1),
        doc: emptyAsMissing(httpLinkSchema),
        demo: emptyAsMissing(httpLinkSchema),
        /** Recommended theme: a folder name of src/app/custom/themes/ */
        theme: emptyAsMissing(z.string()),
        /** Import types offered in the wizard, in this order */
        importTypes: z
            .array(z.enum(MODEL_IMPORT_TYPES))
            .min(1)
            .refine((types) => new Set(types).size === types.length),
        launchOrder: emptyAsMissing(
            z
                .array(launchStepSchema)
                .refine(hasUniqueEnrichmentPositions)
                .transform(keepValidAiSearchFlag),
        ),
        /** false: no enrichment nor precomputation is launched automatically */
        launchEnrichments: emptyAsMissing(z.boolean()),
        /** A "Disabled" tag hides the model from the admin */
        tags: emptyAsMissing(z.array(z.string())),
    })
    // Drop keys left to undefined by emptyAsMissing, so that spreading a model
    // over defaults never overrides them with undefined
    .transform(
        (model) =>
            Object.fromEntries(
                Object.entries(model).filter(
                    ([, value]) => value !== undefined,
                ),
            ) as typeof model,
    )
    // Without automatic launch, the launch order is empty: nothing runs,
    // whereas a missing launch order runs every enrichment of the archive
    .transform(({ launchEnrichments, ...model }) =>
        launchEnrichments === false ? { ...model, launchOrder: [] } : model,
    );

// Without automatic launch, the launch order is ignored, so not validated: a
// leftover invalid one must not reject the model
export const catalogModelSchema = z.preprocess(
    (value) =>
        value &&
        typeof value === 'object' &&
        (value as { launchEnrichments?: unknown }).launchEnrichments === false
            ? { ...value, launchOrder: undefined }
            : value,
    modelSchema,
);

export type ModelLaunchStep = z.infer<typeof launchStepSchema>;

// The run order of launch steps: by position, a precomputation before an
// enrichment of the same position (for a stable sort)
export const compareLaunchSteps = (
    a: Pick<ModelLaunchStep, 'position' | 'type'>,
    b: Pick<ModelLaunchStep, 'position' | 'type'>,
) =>
    a.position - b.position ||
    Number(b.type === 'precomputed') - Number(a.type === 'precomputed');
export type CatalogModel = z.infer<typeof catalogModelSchema>;

// The steps of a type in the model's launch order (0 without a launch order)
export const countLaunchSteps = (
    model: Pick<CatalogModel, 'launchOrder'>,
    type: ModelLaunchStepType,
): number =>
    model.launchOrder?.filter((step) => step.type === type).length ?? 0;

// the model has the precomputed of an AI search in its launch order
export const offersAiSearch = (
    model: Pick<CatalogModel, 'launchOrder'> | undefined,
): boolean => !!model?.launchOrder?.some((step) => step.aiSearch);

// given in the site wizard, written into the theme settings with the model;
// the theme replaces the one of the catalog and of the archive
export const SITE_INFO_KEYS = ['siteName', 'siteDescription', 'theme'] as const;

export type SiteInfo = {
    [key in (typeof SITE_INFO_KEYS)[number]]?: string;
} & {
    // publish the site once its generation is over
    autoPublish?: boolean;
    // add the AI search to the site (the model offers it)
    aiSearch?: boolean;
};

export const getModelTitleKey = (id: string) => `mc_${id}_title`;
export const getModelNameKey = (id: string) => `mc_${id}_name`;
export const getModelDescriptionKey = (id: string) => `mc_${id}_description`;
export const getModelImportHelpKey = (id: string) => `mc_${id}_import_help`;
// the label of a launch step for a model (optional, else its rank is shown)
export const getModelLaunchStepLabelKey = (
    id: string,
    type: ModelLaunchStepType,
    name: string,
) => `mc_${id}_${type}_${name}`;
