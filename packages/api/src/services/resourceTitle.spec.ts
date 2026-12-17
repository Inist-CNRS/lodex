import { hasResourceTitle } from './resourceTitle';

const ctxWith = (title: unknown) => ({
    field: { findResourceTitle: async () => title },
});

describe('hasResourceTitle', () => {
    it('is true when a field is the resource title', async () => {
        expect(
            await hasResourceTitle(ctxWith({ name: 'title', overview: 1 })),
        ).toBe(true);
    });

    it('is false without a resource title field', async () => {
        expect(await hasResourceTitle(ctxWith(null))).toBe(false);
    });
});
