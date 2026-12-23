import { getFacetFilters } from './useListPublishedDatasetByFieldValue';

describe('getFacetFilters', () => {
    it('should OR the values of a facet and AND the facets', () => {
        expect(
            getFacetFilters({
                country: [{ value: 'France' }, { value: 'Spain' }],
                year: [{ value: '2020' }],
            }),
        ).toStrictEqual([
            { fieldName: 'country', value: ['France', 'Spain'] },
            { fieldName: 'year', value: '2020' },
        ]);
    });
});
