import {
    getDiscussionsStorageKey,
    getStoredDiscussionId,
    getStoredDiscussions,
    storeDiscussionId,
    parseStoredDiscussions,
    storeDiscussions,
} from './aiSearchStorage';

const entry = {
    id: 'a',
    title: 'Tarte aux pommes',
    createdAt: '2026-12-09T12:35:00.000Z',
};

describe('aiSearchStorage, the list of discussions', () => {
    afterEach(() => localStorage.clear());

    it('is stored under a key of its own, per instance', () => {
        expect(getDiscussionsStorageKey()).toBe(
            'default:ai-search-discussions',
        );
    });

    it('reads back what it stores', () => {
        storeDiscussions([entry]);

        expect(getStoredDiscussions()).toEqual([entry]);
    });

    it('is empty when nothing is stored', () => {
        expect(getStoredDiscussions()).toEqual([]);
    });

    it.each([
        'not json',
        '{}',
        '"a"',
        '[1, null, {"title": "no id"}, {"id": ""}]',
    ])('ignores invalid data %s', (raw) => {
        localStorage.setItem(getDiscussionsStorageKey(), raw);

        expect(getStoredDiscussions()).toEqual([]);
    });

    it('keeps the valid entries of a partly invalid list', () => {
        expect(
            parseStoredDiscussions(JSON.stringify([entry, { title: 'no id' }])),
        ).toEqual([entry]);
    });

    it('defaults a missing title or creation date to an empty string', () => {
        expect(parseStoredDiscussions(JSON.stringify([{ id: 'a' }]))).toEqual([
            { id: 'a', title: '', createdAt: '' },
        ]);
    });

    it('never throws when the storage is full or blocked', () => {
        const setItem = jest
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(() => {
                throw new Error('QuotaExceededError');
            });
        const getItem = jest
            .spyOn(Storage.prototype, 'getItem')
            .mockImplementation(() => {
                throw new Error('SecurityError');
            });
        try {
            expect(() => storeDiscussions([entry])).not.toThrow();
            expect(() => storeDiscussionId('a')).not.toThrow();
            expect(getStoredDiscussions()).toEqual([]);
            expect(getStoredDiscussionId()).toBeNull();
        } finally {
            setItem.mockRestore();
            getItem.mockRestore();
        }
    });

    it('is empty for a removed key', () => {
        expect(parseStoredDiscussions(null)).toEqual([]);
    });
});
