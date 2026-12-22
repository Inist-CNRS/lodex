import {
    getDisplayPath,
    getFieldForSpecificScope,
    getFieldToCaptionForSpecificScope,
    isSiteScope,
} from './scope';
import { validateScope } from './validateFields';

const fields = [
    { name: 'home', scope: 'dataset' },
    { name: 'graph', scope: 'graphic' },
    { name: 'doc', scope: 'document' },
    { name: 'p1', scope: 'page', pageId: 'p1' },
    { name: 'p2', scope: 'page', pageId: 'p2' },
];
const names = (list: { name: string }[]) => list.map(({ name }) => name);

describe('scope', () => {
    it('should accept page as a field scope', () => {
        expect(validateScope({ scope: 'page' }, false).isValid).toBe(true);
    });

    it.each([getFieldForSpecificScope, getFieldToCaptionForSpecificScope])(
        'should keep the fields of each page apart (%p)',
        (getFields) => {
            expect(names(getFields(fields, 'page', undefined, 'p1'))).toEqual([
                'p1',
            ]);
            expect(names(getFields(fields, 'dataset'))).not.toContain('p1');
            expect(names(getFields(fields, 'graphic'))).not.toContain('p1');
        },
    );

    it('should tell the scopes shown outside the resources', () => {
        expect(
            ['dataset', 'graphic', 'page', 'document', 'collection'].filter(
                isSiteScope,
            ),
        ).toEqual(['dataset', 'graphic', 'page']);
    });

    it.each([
        ['dataset', {}, '/display/dataset'],
        ['graphic', {}, '/display/graphic'],
        ['document', {}, '/display/document/main'],
        [
            'document',
            { subresourceId: 's' },
            '/display/document/subresource/s',
        ],
        ['page', { pageId: 'p' }, '/display/pages/p'],
        ['page', {}, '/display/pages'],
    ])('should give the admin path of %s %p', (scope, ids, path) => {
        expect(getDisplayPath(scope, ids)).toBe(path);
    });
});
