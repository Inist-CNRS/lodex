import { ensureVectorIndex } from '../src/ensureVectorIndex';

const index = {
    name: 'vector_index',
    type: 'vectorSearch',
    definition: { fields: [{ path: 'value', numDimensions: 3 }] },
};

// each call of listSearchIndexes / aggregate returns the next value, then the last
const sequence = (values: unknown[]) => {
    let call = 0;
    return jest.fn(() => ({
        toArray: () => {
            const value = values[Math.min(call++, values.length - 1)];
            return value instanceof Error
                ? Promise.reject(value)
                : Promise.resolve(value);
        },
    }));
};

const fakeCollection = ({
    indexes = [[]] as unknown[],
    searches = [[{ id: 'uid:/a' }]] as unknown[],
    count = 5,
    createSearchIndex = jest.fn(),
} = {}) =>
    ({
        createSearchIndex,
        listSearchIndexes: sequence(indexes),
        aggregate: sequence(searches),
        estimatedDocumentCount: jest.fn().mockResolvedValue(count),
    }) as any;

const options = { timeoutMs: 1000, intervalMs: 1 };

describe('ensureVectorIndex', () => {
    it('creates a missing index and waits until a search finds documents', async () => {
        const collection = fakeCollection({
            searches: [
                new Error(
                    'cannot query vector index while in state NOT_STARTED',
                ),
                [],
                [{ id: 'uid:/a' }],
            ],
        });
        await ensureVectorIndex(collection, index, options);
        expect(collection.createSearchIndex).toHaveBeenCalledWith(index);
        expect(collection.aggregate).toHaveBeenCalledTimes(3);
        expect(collection.aggregate).toHaveBeenCalledWith([
            {
                $vectorSearch: {
                    index: 'vector_index',
                    path: 'value',
                    queryVector: [1, 1, 1],
                    exact: true,
                    limit: 1,
                },
            },
        ]);
    });

    it('does nothing more for a queryable index', async () => {
        const collection = fakeCollection({
            indexes: [[{ name: 'vector_index', queryable: true }]],
        });
        await ensureVectorIndex(collection, index, options);
        expect(collection.createSearchIndex).not.toHaveBeenCalled();
        expect(collection.aggregate).not.toHaveBeenCalled();
    });

    it('searches an index reported as pending: mongot reports it late', async () => {
        const collection = fakeCollection({
            indexes: [[{ name: 'vector_index', status: 'PENDING' }]],
        });
        await ensureVectorIndex(collection, index, options);
        expect(collection.createSearchIndex).not.toHaveBeenCalled();
        expect(collection.aggregate).toHaveBeenCalledTimes(1);
    });

    it('does not wait on an empty collection', async () => {
        const collection = fakeCollection({ count: 0, searches: [[]] });
        await ensureVectorIndex(collection, index, options);
        expect(collection.createSearchIndex).toHaveBeenCalled();
        expect(collection.aggregate).not.toHaveBeenCalled();
    });

    it('goes on when a concurrent search created the index', async () => {
        const collection = fakeCollection({
            indexes: [[], [{ name: 'vector_index' }]],
            createSearchIndex: jest
                .fn()
                .mockRejectedValue(new Error('Duplicate Index')),
        });
        await expect(
            ensureVectorIndex(collection, index, options),
        ).resolves.toBeUndefined();
    });

    it('throws when the index cannot be created', async () => {
        const collection = fakeCollection({
            createSearchIndex: jest
                .fn()
                .mockRejectedValue(new Error('no mongot')),
        });
        await expect(
            ensureVectorIndex(collection, index, options),
        ).rejects.toThrow('no mongot');
    });

    it('stops waiting after the timeout', async () => {
        const collection = fakeCollection({ searches: [[]] });
        await ensureVectorIndex(collection, index, {
            timeoutMs: 20,
            intervalMs: 5,
        });
        expect(collection.aggregate.mock.calls.length).toBeGreaterThan(1);
    });
});
