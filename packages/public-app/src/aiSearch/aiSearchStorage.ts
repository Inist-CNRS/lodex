// the page is also rendered on the server: no window, no localStorage there
const hasStorage = () =>
    typeof window !== 'undefined' && typeof localStorage !== 'undefined';

// A full or blocked storage (private mode, cookies refused) must not break the
// page: what it cannot keep is only lost on the next visit.
// undefined: no storage to read
// (the key is computed inside: it reads window)
const readItem = (getKey: () => string): string | null | undefined => {
    try {
        return hasStorage() ? localStorage.getItem(getKey()) : undefined;
    } catch {
        return undefined;
    }
};

const writeItem = (getKey: () => string, value: string | null): void => {
    try {
        if (!hasStorage()) {
            return;
        }
        if (value === null) {
            localStorage.removeItem(getKey());
        } else {
            localStorage.setItem(getKey(), value);
        }
    } catch {
        // full or blocked: kept in the page only
    }
};

// one key per instance
const tenantKey = (suffix: string) =>
    // @ts-expect-error TS2339
    `${window.__TENANT__ || 'default'}:${suffix}`;

export const getStorageKey = () => tenantKey('ai-search');

export const getStoredDiscussionId = (): string | null =>
    readItem(getStorageKey) || null;

export const storeDiscussionId = (id: string): void =>
    writeItem(getStorageKey, id);

export const forgetDiscussionId = (): void => writeItem(getStorageKey, null);

// The discussions of this browser, for this instance: the server keeps their
// messages, only the browser knows which ones are its own
export type StoredDiscussion = {
    id: string;
    title: string;
    createdAt: string; // ISO string, '' when not known yet
};

export const getDiscussionsStorageKey = () =>
    tenantKey('ai-search-discussions');

const asString = (value: unknown) => (typeof value === 'string' ? value : '');

// never throws: data written by another version or by hand is dropped
export const parseStoredDiscussions = (
    raw: string | null,
): StoredDiscussion[] => {
    let parsed: unknown;
    try {
        parsed = raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
    if (!Array.isArray(parsed)) {
        return [];
    }
    return parsed
        .filter(
            (item): item is Record<string, unknown> =>
                !!item &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                item.id !== '',
        )
        .map((item) => ({
            id: item.id as string,
            title: asString(item.title),
            createdAt: asString(item.createdAt),
        }));
};

// null when there is no storage to read (server, blocked)
export const readStoredDiscussions = (): StoredDiscussion[] | null => {
    const raw = readItem(getDiscussionsStorageKey);
    return raw === undefined ? null : parseStoredDiscussions(raw);
};

export const getStoredDiscussions = (): StoredDiscussion[] =>
    readStoredDiscussions() ?? [];

export const storeDiscussions = (discussions: StoredDiscussion[]): void =>
    writeItem(getDiscussionsStorageKey, JSON.stringify(discussions));
