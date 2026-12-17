import { act, renderHook } from '@testing-library/react';
import {
    getDiscussionsStorageKey,
    getStorageKey,
    getStoredDiscussions,
    storeDiscussions,
} from './aiSearchStorage';
import { useAiSearchDiscussions } from './useAiSearchDiscussions';

const older = {
    id: 'a',
    title: 'Older',
    createdAt: '2026-12-01T10:00:00.000Z',
};
const newer = {
    id: 'b',
    title: 'Newer',
    createdAt: '2026-12-08T10:00:00.000Z',
};

const dispatchStorage = (key: string, newValue: string | null) =>
    act(() => {
        window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    });

describe('useAiSearchDiscussions', () => {
    afterEach(() => localStorage.clear());

    it('starts from the stored list, newest first', () => {
        storeDiscussions([older, newer]);

        const { result } = renderHook(() => useAiSearchDiscussions());

        expect(result.current.discussions).toEqual([newer, older]);
    });

    it('lists the discussion stored before the list existed', () => {
        localStorage.setItem(getStorageKey(), 'old');

        const { result } = renderHook(() => useAiSearchDiscussions());

        const migrated = { id: 'old', title: '', createdAt: '' };
        expect(result.current.discussions).toEqual([migrated]);
        expect(getStoredDiscussions()).toEqual([migrated]);
    });

    it('lists the discussions without a creation date last', () => {
        storeDiscussions([older]);
        localStorage.setItem(getStorageKey(), 'old');

        const { result } = renderHook(() => useAiSearchDiscussions());

        expect(result.current.discussions.map(({ id }) => id)).toEqual([
            'a',
            'old',
        ]);
    });

    it('adds a discussion first and stores it', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() => result.current.add(newer));

        expect(result.current.discussions).toEqual([newer, older]);
        expect(getStoredDiscussions()).toEqual([newer, older]);
    });

    it('does not add a discussion already listed', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() => result.current.add({ ...older, title: 'Other' }));

        expect(result.current.discussions).toEqual([older]);
    });

    it('renames a discussion and stores it', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() => result.current.rename('a', 'Renamed'));

        expect(result.current.discussions).toEqual([
            { ...older, title: 'Renamed' },
        ]);
        expect(getStoredDiscussions()[0].title).toBe('Renamed');
    });

    it('removes a discussion and stores it', () => {
        storeDiscussions([older, newer]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() => result.current.remove('a'));

        expect(result.current.discussions).toEqual([newer]);
        expect(getStoredDiscussions()).toEqual([newer]);
    });

    it('fills an empty title and creation date', () => {
        localStorage.setItem(getStorageKey(), 'old');
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() =>
            result.current.fill('old', {
                title: 'First question',
                createdAt: '2026-12-03T12:35:00.000Z',
            }),
        );

        expect(getStoredDiscussions()).toEqual([
            {
                id: 'old',
                title: 'First question',
                createdAt: '2026-12-03T12:35:00.000Z',
            },
        ]);
    });

    it('never overwrites a known title or creation date', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        act(() =>
            result.current.fill('a', {
                title: 'First question',
                createdAt: '2026-12-09T00:00:00.000Z',
            }),
        );

        expect(result.current.discussions).toEqual([older]);
    });

    it('follows the changes made in another tab', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        dispatchStorage(getDiscussionsStorageKey(), JSON.stringify([newer]));

        expect(result.current.discussions).toEqual([newer]);
    });

    it('keeps a discussion another tab stored before its storage event came', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());
        // written by another tab, its event not delivered yet
        storeDiscussions([older, newer]);

        const third = {
            id: 'c',
            title: 'Third',
            createdAt: '2026-12-09T10:00:00.000Z',
        };
        act(() => result.current.add(third));

        expect(getStoredDiscussions()).toEqual([third, older, newer]);
        expect(result.current.discussions).toEqual([third, newer, older]);
    });

    it('ignores the changes of other keys', () => {
        storeDiscussions([older]);
        const { result } = renderHook(() => useAiSearchDiscussions());

        dispatchStorage('other', JSON.stringify([newer]));

        expect(result.current.discussions).toEqual([older]);
    });
});
