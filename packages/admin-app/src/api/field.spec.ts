import fetch from '@lodex/frontend-common/fetch/fetch';
import fieldApi from './field';

jest.mock('../adminIndex', () => ({ store: { dispatch: jest.fn() } }));
jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));

describe('field api', () => {
    beforeEach(() => {
        jest.mocked(fetch).mockResolvedValue({ error: new Error('boom') });
    });

    it('patchField returns null on error', async () => {
        expect(
            await fieldApi.patchField({ _id: '1', isFacet: true }),
        ).toBeNull();
    });

    it('patchSearchableFields returns null on error', async () => {
        expect(await fieldApi.patchSearchableFields([])).toBeNull();
    });
});
