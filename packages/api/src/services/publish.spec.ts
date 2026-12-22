import publish from './publish';

// the workers start the queues and load the themes
jest.mock('../workers', () => ({ CancelWorkerError: class extends Error {} }));

jest.mock('./indexSearchableFields', () => jest.fn());

describe('publish', () => {
    it('refuses an empty dataset: there is nothing to publish', async () => {
        const ctx = {
            dataset: { count: jest.fn(async () => 0) },
            field: { findAll: jest.fn(async () => []) },
            publishedDataset: { count: jest.fn(async () => 0) },
            publishDocuments: jest.fn(),
        };
        await expect(publish(ctx)).rejects.toThrow('publish_error_no_line');
        expect(ctx.publishDocuments).not.toHaveBeenCalled();
    });

    it('computes the fields of the pages with those of the home and graphs', async () => {
        const fields = [
            { name: 'home', scope: 'dataset' },
            { name: 'chart', scope: 'graphic' },
            { name: 'fish', scope: 'page', pageId: 'p1' },
            { name: 'title', scope: 'document' },
        ];
        const ctx = {
            tenant: 'publish_pages',
            dataset: { count: async () => 1 },
            field: {
                findAll: async () => fields,
                findSearchableNames: async () => [],
                findFacetNames: async () => [],
            },
            publishedDataset: { count: async () => 0 },
            publishDocuments: jest.fn(),
            publishCharacteristics: jest.fn(),
            publishFacets: jest.fn(),
        };

        await publish(ctx);

        expect(ctx.publishCharacteristics).toHaveBeenCalledWith(
            ctx,
            [fields[0], fields[1], fields[2]],
            1,
        );
        expect(ctx.publishDocuments).toHaveBeenCalledWith(ctx, 1, [fields[3]]);
    });
});
