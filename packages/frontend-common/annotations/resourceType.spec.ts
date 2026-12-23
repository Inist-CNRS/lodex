import { getResourceType } from './resourceType';

describe('getResourceType', () => {
    it.each([
        ['/graph/abcd', 'graphic', 'graph'],
        // the address of a page may start like the one of a graph
        ['/graph-des-ventes', 'page', 'page'],
        ['/animaux-marins', 'page', 'page'],
        ['/', 'dataset', 'home'],
        ['uid:/1234', 'document', 'resource'],
    ])('should tell where %s (%s) is: %s', (uri, scope, type) => {
        expect(getResourceType(uri, { scope })).toBe(type);
    });
});
