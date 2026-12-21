import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    getDiscussionsStorageKey,
    getStoredDiscussionId,
    getStoredDiscussions,
    parseStoredDiscussions,
    readStoredDiscussions,
    storeDiscussions,
    type StoredDiscussion,
} from './aiSearchStorage';

// ISO strings sort like their dates; an unknown date ('') goes last
const newestFirst = (a: StoredDiscussion, b: StoredDiscussion) =>
    b.createdAt.localeCompare(a.createdAt);

// The discussion opened before the list existed (or listed nowhere) becomes an
// entry: its title and date are filled once it is loaded
const readDiscussions = (): StoredDiscussion[] => {
    const discussions = getStoredDiscussions();
    const openId = getStoredDiscussionId();
    if (!openId || discussions.some(({ id }) => id === openId)) {
        return discussions;
    }
    const migrated = [...discussions, { id: openId, title: '', createdAt: '' }];
    storeDiscussions(migrated);
    return migrated;
};

export const useAiSearchDiscussions = () => {
    const [stored, setStored] = useState(readDiscussions);

    // every change starts from the stored list, not from this tab's copy:
    // another tab may have stored its own change before its storage event
    // came; and it is stored at once, for the other tabs
    // (an updater may run twice: storing the same list again is harmless)
    const update = useCallback(
        (change: (discussions: StoredDiscussion[]) => StoredDiscussion[]) =>
            setStored((previous) => {
                // no storage (blocked): this tab's copy is the only one
                const current = readStoredDiscussions() ?? previous;
                const next = change(current);
                if (next !== current) {
                    storeDiscussions(next);
                }
                return next;
            }),
        [],
    );

    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key === getDiscussionsStorageKey()) {
                setStored(parseStoredDiscussions(event.newValue));
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const add = useCallback(
        (entry: StoredDiscussion) =>
            update((discussions) =>
                discussions.some(({ id }) => id === entry.id)
                    ? discussions
                    : [entry, ...discussions],
            ),
        [update],
    );

    const rename = useCallback(
        (id: string, title: string) =>
            update((discussions) =>
                discussions.map((discussion) =>
                    discussion.id === id
                        ? { ...discussion, title }
                        : discussion,
                ),
            ),
        [update],
    );

    // only what is not known yet: a renamed discussion keeps its name
    const fill = useCallback(
        (id: string, values: { title: string; createdAt: string }) =>
            update((discussions) => {
                const index = discussions.findIndex(
                    (discussion) => discussion.id === id,
                );
                const discussion = discussions[index];
                if (!discussion || (discussion.title && discussion.createdAt)) {
                    return discussions;
                }
                const next = [...discussions];
                next[index] = {
                    id,
                    title: discussion.title || values.title,
                    createdAt: discussion.createdAt || values.createdAt,
                };
                return next;
            }),
        [update],
    );

    const remove = useCallback(
        (id: string) =>
            update((discussions) => {
                const next = discussions.filter(
                    (discussion) => discussion.id !== id,
                );
                // the same list when not listed: nothing to store
                return next.length === discussions.length ? discussions : next;
            }),
        [update],
    );

    const discussions = useMemo(() => [...stored].sort(newestFirst), [stored]);

    return { discussions, add, rename, fill, remove };
};
