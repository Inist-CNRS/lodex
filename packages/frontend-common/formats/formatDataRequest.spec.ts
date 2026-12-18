import qs from 'qs';

import {
    getFacetedFormatDataUrl,
    getFormatDataUrl,
    isLocalRoutineSource,
    splitPrecomputedNameAndRoutine,
} from './formatDataRequest';

describe('formatDataRequest', () => {
    const field = { name: 'f' };

    describe('isLocalRoutineSource', () => {
        it.each([
            ['/api/run/syndication/', true],
            ['api/run/syndication/', true],
            ['/instance/demo/api/run/syndication/', true],
            ['https://lodex.fr/api/run/syndication', true],
            [
                'https://lodex.fr/instance/demo/api/run/vsimilar-precomputed?precomputedName=x',
                true,
            ],
            ['https://other.fr/instance/demo/api/run/syndication', false],
            ['https://api.istex.fr/document/?q=x', false],
            ['/api/other/x', false],
            [undefined, false],
            [12, false],
        ])('isLocalRoutineSource(%s) is %s', (value, expected) =>
            expect(isLocalRoutineSource(value, 'https://lodex.fr')).toBe(
                expected,
            ),
        );
    });

    describe('getFormatDataUrl', () => {
        it('adds maxSize and uri to the routine query', () => {
            const result = getFormatDataUrl({
                field,
                value: '/api/run/syndication/',
                params: { maxSize: 10 },
                filter: { maxSize: 240 },
                uri: 'uid:/a',
                withUri: true,
            });
            expect(result).toEqual({
                url: '/api/run/syndication/',
                queryString: expect.stringContaining('maxSize=240'),
            });
            expect(result?.queryString).toContain('uri=');
        });

        it('does not add the uri without withUri', () => {
            const result = getFormatDataUrl({
                field,
                value: '/api/run/syndication/',
                uri: 'uid:/a',
            });
            expect(result?.queryString).not.toContain('uri=');
        });

        it('splits a precomputed value', () => {
            const result = getFormatDataUrl({
                field: {
                    name: 'f',
                    transformers: [{ operation: 'PRECOMPUTED' }],
                },
                value: 'https://lodex.fr/api/run/vsimilar?precomputedName=pc&precomputedValueColumn=v',
                filter: { maxSize: 240 },
            });
            expect(result?.url).toBe('https://lodex.fr/api/run/vsimilar');
            expect(result?.queryString).toContain('precomputedName=pc');
            expect(result?.queryString).toContain('precomputedValueColumn=v');
            expect(result?.queryString).toContain('maxSize=240');
        });

        it('returns null when the value is not a string', () => {
            expect(getFormatDataUrl({ field, value: undefined })).toBeNull();
        });
    });
    describe('getFacetedFormatDataUrl', () => {
        it('adds the facet values, the inverted facets and the search', () => {
            const result = getFacetedFormatDataUrl({
                field,
                value: '/api/run/syndication/',
                params: { orderBy: 'value/asc' },
                filter: { maxSize: 240 },
                appliedFacets: {
                    type: [
                        { value: 'article', count: 3, id: 'id1' },
                        { value: 'book', count: 1, id: 'id2' },
                    ],
                } as never,
                invertedFacets: ['type'],
                match: 'cnrs',
            });
            expect(result.url).toBe('/api/run/syndication/');
            expect(qs.parse(result.queryString)).toEqual({
                type: ['article', 'book'],
                invertedFacets: ['type'],
                match: 'cnrs',
                orderBy: 'value/asc',
                maxSize: '240',
            });
        });

        it('keeps the precomputed name of a precomputed value', () => {
            const result = getFacetedFormatDataUrl({
                field: {
                    name: 'f',
                    transformers: [{ operation: 'PRECOMPUTED' }],
                },
                value: 'https://lodex.fr/api/run/vsimilar?precomputedName=pc',
                appliedFacets: {},
                invertedFacets: [],
                match: null,
            });
            expect(result.url).toBe('https://lodex.fr/api/run/vsimilar');
            expect(qs.parse(result.queryString)).toEqual({
                precomputedName: 'pc',
            });
        });
    });

    describe('splitPrecomputedNameAndRoutine', () => {
        it('should return routine and precomputeName for correct local precompted url', () => {
            const it = splitPrecomputedNameAndRoutine(
                '/api/run/routine?precomputedName=name',
            );

            expect(it.routine).toBe('/api/run/routine');
            expect(it.precomputedName).toBe('name');
        });

        it('should return routine and precomputeName for correct distant precompted url', () => {
            const it = splitPrecomputedNameAndRoutine(
                'https://someserver/routine?precomputedName=name',
            );

            expect(it.routine).toBe('https://someserver/routine');
            expect(it.precomputedName).toBe('name');
        });

        it('should return routine and precomputeName for correct local routine url', () => {
            const it = splitPrecomputedNameAndRoutine('/api/run/routine');

            expect(it.routine).toBe('/api/run/routine');
            expect(it.precomputedName).toBeNull();
        });

        it('should return routine and precomputeName for correct distant routine url', () => {
            const it = splitPrecomputedNameAndRoutine(
                'https://someserver/routine',
            );

            expect(it.routine).toBe('https://someserver/routine');
            expect(it.precomputedName).toBeNull();
        });

        it('should return raw text for incorrect url', () => {
            const it = splitPrecomputedNameAndRoutine('something');

            expect(it.routine).toBe('/something/');
            expect(it.precomputedName).toBeNull();
        });

        it('should return null for empty url', () => {
            const it = splitPrecomputedNameAndRoutine('');

            expect(it.routine).toBeNull();
            expect(it.precomputedName).toBeNull();
        });

        it('should return null for missing url', () => {
            // @ts-expect-error TS2554
            const it = splitPrecomputedNameAndRoutine();

            expect(it.routine).toBeNull();
            expect(it.precomputedName).toBeNull();
        });

        it('should return null for not a string url', () => {
            const it = splitPrecomputedNameAndRoutine(['an', 'array']);

            expect(it.routine).toBeNull();
            expect(it.precomputedName).toBeNull();
        });
    });
});
