// the page is also rendered on the server: no window, no localStorage there
const hasStorage = () =>
    typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export const getStorageKey = () =>
    // @ts-expect-error TS2339
    `${window.__TENANT__ || 'default'}:ai-search`;

export const getStoredDiscussionId = (): string | null =>
    hasStorage() ? localStorage.getItem(getStorageKey()) || null : null;

export const storeDiscussionId = (id: string): void => {
    if (hasStorage()) {
        localStorage.setItem(getStorageKey(), id);
    }
};

export const forgetDiscussionId = (): void => {
    if (hasStorage()) {
        localStorage.removeItem(getStorageKey());
    }
};
