export const SIMILAR_RESOURCES_ROUTINE = 'vsimilar-precomputed';

// Minimum similarity of a new grid or accordion, which the admin can change.
export const DEFAULT_MIN_SIMILARITY = 0.6;

// In initialArgs, not defaultArgs: only a newly chosen format gets it, and a
// format saved before it keeps no minimum until an admin saves it again (see
// displayedInfoFormatOptions). A cleared minimum is saved as null so that
// reopening the format does not bring 0.6 back.
export const similarityInitialArgs = {
    params: { minSimilarity: DEFAULT_MIN_SIMILARITY },
};

// The Lodex routines that return resources for the grid and the accordion,
// and accept the fields to display (titleField…).
const RESOURCE_ROUTINES = [
    'syndication',
    'syndication-from',
    'join-by',
    'filter',
    'vsearch-precomputed',
    SIMILAR_RESOURCES_ROUTINE,
] as const;

type Transformer = {
    operation: string;
    args?: { name: string; value?: unknown }[];
};

const getArgValue = (transformer: Transformer, name: string): unknown =>
    transformer.args?.find((arg) => arg.name === name)?.value;

// Matches the exact routine name: not a longer name such as vsimilar-precomputed-v2.
const ROUTINE_PATTERN = new RegExp(
    `/api/run/(${RESOURCE_ROUTINES.join('|')})(?:[/?#]|$)`,
);

const getSourceUrl = (transformers?: Transformer[]): unknown => {
    const first = transformers?.[0];
    if (first?.operation === 'PRECOMPUTED') {
        return getArgValue(first, 'routine');
    }
    if (first?.operation === 'ROUTINE') {
        return getArgValue(first, 'value');
    }
    return undefined;
};

// The name of the Lodex resource routine the field's source calls, if any.
export const getResourcesSourceRoutine = (
    transformers?: Transformer[],
): string | undefined => {
    const url = getSourceUrl(transformers);
    return typeof url === 'string'
        ? url.match(ROUTINE_PATTERN)?.[1]
        : undefined;
};

export const isKnownResourcesSource = (transformers?: Transformer[]): boolean =>
    getResourcesSourceRoutine(transformers) !== undefined;

export const isSimilarResourcesSource = (
    transformers?: Transformer[],
): boolean =>
    getResourcesSourceRoutine(transformers) === SIMILAR_RESOURCES_ROUTINE;

const formatters = new Map<string, Intl.NumberFormat>();

export const formatSimilarity = (
    value: number,
    locale: 'fr' | 'en',
): string => {
    let formatter = formatters.get(locale);
    if (!formatter) {
        formatter = new Intl.NumberFormat(locale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
        formatters.set(locale, formatter);
    }
    return formatter.format(value);
};

/**
 * Parses a user typed similarity degree (comma or dot as decimal separator).
 * Returns a number in [0, 1], or undefined when the input is empty or invalid.
 */
export const parseSimilarityInput = (value: string): number | undefined => {
    const normalized = value.trim().replace(',', '.');
    if (!/^\d*\.?\d+$|^\d+\.$/.test(normalized)) {
        return undefined;
    }
    const parsed = Number(normalized);
    return parsed >= 0 && parsed <= 1 ? parsed : undefined;
};
