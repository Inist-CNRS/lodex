import { getEditFieldRedirectUrl } from './FieldGrid';

jest.mock('../api/field', () => ({
    duplicateField: jest.fn(),
}));

describe('getEditFieldRedirectUrl', () => {
    it.each([
        ['dataset', {}, '/display/dataset/edit/abcd'],
        ['document', {}, '/display/document/main/edit/abcd'],
        [
            'document',
            { subresourceId: 's1' },
            '/display/document/subresource/s1/edit/abcd',
        ],
        ['page', { pageId: 'p1' }, '/display/pages/p1/edit/abcd'],
    ])('should open a field of the scope %s %j', (scope, owner, url) => {
        expect(getEditFieldRedirectUrl('abcd', scope, owner)).toBe(url);
    });
});
