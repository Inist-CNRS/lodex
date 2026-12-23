// what the assistant can answer on this instance, per language: shown under
// the greeting of the AI search
export const AI_SEARCH_DESCRIPTION_LANGUAGES = ['fr', 'en'] as const;

export type AiSearchDescription = Partial<
    Record<(typeof AI_SEARCH_DESCRIPTION_LANGUAGES)[number], string>
>;

export type AiSearchConfig = {
    enabled: boolean;
    precomputedName: string | null;
    description?: AiSearchDescription;
};

export const AI_SEARCH_DESCRIPTION_MAX_LENGTH = 500;

// the most discussion ids one search request takes: the browser splits its
// list in batches of this size
export const AI_SEARCH_MAX_DISCUSSION_IDS = 200;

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

/**
 * The scope texts worth showing, trimmed and cut to their maximum length, or
 * null when none is: the config may have been edited by hand.
 */
export const getAiSearchDescription = (
    aiSearch: Partial<AiSearchConfig> | null | undefined,
): AiSearchDescription | null => {
    const description: unknown = aiSearch?.description;
    if (!description || typeof description !== 'object') {
        return null;
    }
    const texts: AiSearchDescription = {};
    for (const language of AI_SEARCH_DESCRIPTION_LANGUAGES) {
        const text = (description as Record<string, unknown>)[language];
        if (typeof text === 'string' && text.trim()) {
            texts[language] = text
                .trim()
                .slice(0, AI_SEARCH_DESCRIPTION_MAX_LENGTH);
        }
    }
    return Object.keys(texts).length > 0 ? texts : null;
};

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

/**
 * The menu with the AI search item added before the advanced one (at the end
 * without one), unless it is already there.
 */
export const addAiSearchMenuItem = <
    T extends { role?: string; position?: string },
>(
    menu: T[] = [],
): (T | typeof AI_SEARCH_MENU_ITEM)[] => {
    if (menu.some((item) => item.role === AI_SEARCH_MENU_ROLE)) {
        return menu;
    }
    const advancedIndex = menu.findIndex(
        (item) => item.position === 'advanced' || item.role === 'advanced',
    );
    const index = advancedIndex === -1 ? menu.length : advancedIndex;
    return [...menu.slice(0, index), AI_SEARCH_MENU_ITEM, ...menu.slice(index)];
};

export type AiSearchDocument = {
    uri: string;
    title: string | null;
    ref?: string;
};

// what the ai-search routine sent to each web service, and its raw answer
// (an error is { error, status, responseText }), by service name
export type AiSearchDebug = Record<
    string,
    { request?: unknown; response?: unknown }
>;

export type AiSearchMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    status?: 'pending' | 'done' | 'error';
    documents?: AiSearchDocument[];
    error?: string;
    // only for an answer asked in debug mode, by an admin
    debug?: AiSearchDebug;
    createdAt: Date | string; // Date in the API, ISO string once serialized to the front
};
