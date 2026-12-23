import publication from './publication';

describe('publication', () => {
    const fields = [{ foo: 'foo', count: 0 }];
    const lastCharacteristics = { characteristic1: 'characteristic1_value' };

    const buildCtx = (publishedDocument: unknown): any => ({
        field: {
            findAll: () => Promise.resolve(fields),
        },
        publishedCharacteristic: {
            findLastVersion: () => Promise.resolve(lastCharacteristics),
        },
        publishedDataset: {
            findOne: () => Promise.resolve(publishedDocument),
        },
    });

    it('should return the correct status if no dataset has been published', async () => {
        const ctx = buildCtx(null);

        await publication(ctx);

        expect(ctx.body).toEqual({
            characteristics: [lastCharacteristics],
            fields,
            published: false,
        });
    });

    it('should return the correct status if a dataset has been published', async () => {
        const ctx = buildCtx({ _id: 'id' });

        await publication(ctx);

        expect(ctx.body).toEqual({
            characteristics: [lastCharacteristics],
            fields,
            published: true,
        });
    });
});

describe('publication of the pages', () => {
    const fields = [
        { name: 'home', scope: 'dataset' },
        { name: 'shown', scope: 'page', pageId: 'visible' },
        { name: 'draft', scope: 'page', pageId: 'hidden' },
    ];
    const buildCtx = (isAdmin: boolean): any => ({
        state: { isAdmin },
        field: { findAll: () => Promise.resolve(fields) },
        page: {
            findVisible: () =>
                Promise.resolve([{ _id: { toString: () => 'visible' } }]),
        },
        publishedCharacteristic: {
            findLastVersion: () =>
                Promise.resolve({ home: 'h', shown: 's', draft: 'secret' }),
        },
        publishedDataset: { findOne: () => Promise.resolve(null) },
    });

    it('should not show the fields of a hidden page to a visitor', async () => {
        const ctx = buildCtx(false);

        await publication(ctx);

        expect(ctx.body.fields.map(({ name }: any) => name)).toEqual([
            'home',
            'shown',
        ]);
        expect(ctx.body.characteristics).toEqual([{ home: 'h', shown: 's' }]);
    });

    it('should show every field to an admin', async () => {
        const ctx = buildCtx(true);

        await publication(ctx);

        expect(ctx.body.fields).toHaveLength(3);
        expect(ctx.body.characteristics[0].draft).toBe('secret');
    });
});
