export type AiSearchConfig = {
    enabled: boolean;
    precomputedName: string | null;
};

export const AI_SEARCH_MENU_ROLE = 'ai-search';

/**
 * The precomputed the AI search runs on, or null when the AI search is not
 * available: disabled, or no precomputed chosen. The one rule for the menu,
 * the public config and the questions.
 */
export const getAiSearchPrecomputedName = (
    aiSearch: Partial<AiSearchConfig> | null | undefined,
): string | null => {
    const { enabled, precomputedName } = aiSearch ?? {};
    return enabled && typeof precomputedName === 'string' && precomputedName
        ? precomputedName
        : null;
};

export const isAiSearchAvailable = (
    aiSearch: Partial<AiSearchConfig> | null | undefined,
): boolean => getAiSearchPrecomputedName(aiSearch) !== null;

// The vectors script of the workers (precomputed/vectors.ini), stored as
// ezs:/precomputed/vectors from the catalog or with the workers URL: the only
// precomputed whose result the ai-search routine can search
const VECTORS_SCRIPT = /\/precomputed\/vectors\/?(?:[?#]|$)/;

export const isVectorPrecomputed = ({
    webServiceUrl,
}: {
    webServiceUrl?: unknown;
}): boolean =>
    typeof webServiceUrl === 'string' && VECTORS_SCRIPT.test(webServiceUrl);

// Same item as the one in configTenant.json (the default menu)
export const AI_SEARCH_MENU_ITEM = {
    label: { en: 'AI Search', fr: 'Recherche IA' },
    icon: 'AutoAwesome',
    position: 'right',
    role: AI_SEARCH_MENU_ROLE,
};

export type AiSearchDocument = {
    uri: string;
    title: string | null;
    ref?: string;
};

export type AiSearchMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    status?: 'pending' | 'done' | 'error';
    documents?: AiSearchDocument[];
    error?: string;
    createdAt: Date | string; // Date in the API, ISO string once serialized to the front
};
