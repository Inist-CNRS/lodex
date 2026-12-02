import getPublishedDatasetFilter, {
    addFacetToFilters,
    addMatchToFilters,
    addRegexToFilters,
    addKeyToFilters,
    getValueQueryFragment,
} from '../src/getPublishedDatasetFilter';

describe('getPublishedDatasetFilter', () => {
    describe('addFacetToFilters', () => {
        it('should add facet to filters', () => {
            const facets = {
                facet: 'value',
                otherFacet: 'other value',
            };
            const facetNames = ['facet', 'otherFacet'];
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $and: [
                    { 'versions.facet': 'value' },
                    { 'versions.otherFacet': 'other value' },
                ],
            });
        });

        it('should add single facet in array to filters', () => {
            const facets = {
                facet: ['value'],
                otherFacet: ['other value'],
            };
            const facetNames = ['facet', 'otherFacet'];
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $and: [
                    { 'versions.facet': 'value' },
                    { 'versions.otherFacet': 'other value' },
                ],
            });
        });

        it('should add multiple facet to filters', () => {
            const facets = {
                facet: ['value', 'other value'],
            };
            const facetNames = ['facet', 'otherFacet'];
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $and: [
                    {
                        $or: [
                            { 'versions.facet': 'value' },
                            { 'versions.facet': 'other value' },
                        ],
                    },
                ],
            });
        });

        it('should ignore facet not in facetNames', () => {
            const facets = {
                facet: 'value',
                otherFacet: 'other value',
            };
            const facetNames = ['otherFacet'];
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $and: [{ 'versions.otherFacet': 'other value' }],
            });
        });

        it('should return filters if no facets', () => {
            const facets = null;
            const facetNames = ['facet', 'otherFacet'];
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });

        it('should return filters if no facets names', () => {
            const facets = {
                facet: 'value',
                otherFacet: 'other value',
            };
            const facetNames = null;
            expect(
                addFacetToFilters(
                    facets,
                    facetNames,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });
    });

    describe('getValueQueryFragment', () => {
        it('should return query fragment for fieldName with value', () => {
            // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            expect(getValueQueryFragment('fieldName', 'value', false)).toEqual({
                'versions.fieldName': 'value',
            });
        });

        it('should return query fragment for filedName not with value if inverted is true', () => {
            // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            expect(getValueQueryFragment('fieldName', 'value', true)).toEqual({
                'versions.fieldName': { $ne: 'value' },
            });
        });

        it('should return query fragment for fieldName with [value]', () => {
            expect(
                getValueQueryFragment('fieldName', ['value'], false),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                'versions.fieldName': 'value',
            });
        });

        it('should return query fragment for filedName not with value if inverted is true', () => {
            // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            expect(getValueQueryFragment('fieldName', ['value'], true)).toEqual(
                {
                    'versions.fieldName': { $ne: 'value' },
                },
            );
        });

        it('should return query fragment for fieldName with value1 or value2', () => {
            expect(
                getValueQueryFragment('fieldName', ['value1', 'value2'], false),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                $or: [
                    { 'versions.fieldName': 'value1' },
                    { 'versions.fieldName': 'value2' },
                ],
            });
        });

        it('should return query fragment for filedName not with value if inverted is true', () => {
            expect(
                getValueQueryFragment('fieldName', ['value1', 'value2'], true),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                $nor: [
                    { 'versions.fieldName': 'value1' },
                    { 'versions.fieldName': 'value2' },
                ],
            });
        });
    });

    describe('addMatchToFilters', () => {
        it('should add a text search with the matching query', () => {
            const match = 'match';
            const searchableFields = ['field1', 'field2'];
            expect(
                addMatchToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $text: { $search: 'match' },
            });
        });

        it('should return filters if no match', () => {
            const match = null;
            const searchableFields = ['field1', 'field2'];
            expect(
                addMatchToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });

        it('should return filters if no searchableFields', () => {
            const match = 'match';
            const searchableFields = null;
            expect(
                addMatchToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });
    });

    describe('addRegexToFilters', () => {
        it('should add regex filters for each searchablefields to filters', () => {
            const match = 'match';
            const searchableFields = ['field1', 'field2'];
            expect(
                addRegexToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                $or: [
                    { 'versions.field1': { $regex: /match/, $options: 'i' } },
                    { 'versions.field2': { $regex: /match/, $options: 'i' } },
                ],
            });
        });

        it('should return filters if no match', () => {
            const match = null;
            const searchableFields = ['field1', 'field2'];
            expect(
                addRegexToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });

        it('should return filters if no searchableFields', () => {
            const match = 'match';
            const searchableFields = null;
            expect(
                addMatchToFilters(match, searchableFields)({ filter: 'data' }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });
    });

    describe('addKeyToFilters', () => {
        it('should add value at key to filters', () => {
            expect(
                addKeyToFilters(
                    'key',
                    'value',
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
                key: 'value',
            });
        });

        it('should return filters if no values', () => {
            expect(
                addKeyToFilters(
                    'key',
                    null,
                )({
                    filter: 'data',
                }),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({
                filter: 'data',
            });
        });
    });

    describe('uri filter', () => {
        it('should filter on the uris with $in', () => {
            expect(
                getPublishedDatasetFilter({ uris: ['uid:/a', 'uid:/b'] }).uri,
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({ $in: ['uid:/a', 'uid:/b'] });
        });

        it('should keep a single uri as is', () => {
            expect(
                getPublishedDatasetFilter({ uri: 'uid:/a' }).uri,
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual('uid:/a');
        });

        it('should not turn an array uri into $in', () => {
            expect(
                addKeyToFilters('uri', ['uid:/a', 'uid:/b'])({}),
                // @ts-expect-error TS(2551): Property 'toEqual' does not exist on type 'Asserti... Remove this comment to see the full error message
            ).toEqual({ uri: ['uid:/a', 'uid:/b'] });
        });
    });
});
