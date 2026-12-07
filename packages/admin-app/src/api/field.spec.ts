import fetch from '@lodex/frontend-common/fetch/fetch';
import fieldApi from './field';

jest.mock('../adminIndex', () => ({ store: { dispatch: jest.fn() } }));
jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));

describe('duplicateField', () => {
    it('returns nothing when the copy fails, so that the caller reports it', async () => {
        (fetch as jest.Mock).mockResolvedValue({ error: new Error('boom') });

        expect(await fieldApi.duplicateField({ fieldId: 'id' })).toBeFalsy();
    });

    it('returns the copy', async () => {
        (fetch as jest.Mock).mockResolvedValue({ response: { _id: 'copy' } });

        expect(await fieldApi.duplicateField({ fieldId: 'id' })).toEqual({
            _id: 'copy',
        });
    });
});
