import fetch from '@lodex/frontend-common/fetch/fetch';
import fieldApi from './field';
import { store } from '../adminIndex';
import { saveFieldSuccess } from '@lodex/frontend-common/fields/reducer';

jest.mock('../adminIndex', () => ({ store: { dispatch: jest.fn() } }));
jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));

describe('field api', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fetch).mockResolvedValue({ error: new Error('boom') });
    });

    it('dispatches saveFieldSuccess when duplicating a field succeeds', async () => {
        const response = { _id: '2', name: 'newName', label: 'Titre_copy' };
        jest.mocked(fetch).mockResolvedValue({ response });

        expect(await fieldApi.duplicateField({ fieldId: '1' })).toEqual(
            response,
        );
        expect(store.dispatch).toHaveBeenCalledWith(saveFieldSuccess());
    });

    it('does not dispatch saveFieldSuccess when duplicating a field fails', async () => {
        await fieldApi.duplicateField({ fieldId: '1' });

        expect(store.dispatch).not.toHaveBeenCalled();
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
