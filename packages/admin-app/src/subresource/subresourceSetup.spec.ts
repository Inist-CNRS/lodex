import {
    getCandidateColumns,
    getKeys,
    getSubresourceFieldBody,
    suggestIdentifier,
    suggestTitle,
} from './subresourceSetup';

const lines = [
    {
        authors: '[{"id":1,"name":"a"},{"id":2,"name":"b"}]',
        meta: '{"x":1}',
        title: 'T',
        tags: '["a"]',
    },
];
const columns = ['authors', 'meta', 'title', 'tags'];

describe('subresourceSetup', () => {
    describe('getKeys', () => {
        it('returns the keys of the first object of a list', () => {
            expect(getKeys('[{"a":1}]')).toEqual(['a']);
        });

        it('returns no key for a plain string', () => {
            expect(getKeys('x')).toEqual([]);
        });
    });

    describe('getCandidateColumns', () => {
        it('offers every column, those holding objects first', () => {
            expect(getCandidateColumns(columns, lines, [])).toEqual([
                {
                    column: 'authors',
                    count: 2,
                    keys: ['id', 'name'],
                    usedBy: null,
                },
                { column: 'meta', count: 1, keys: ['x'], usedBy: null },
                // an object may be further down than the excerpt
                { column: 'title', count: 0, keys: [], usedBy: null },
                { column: 'tags', count: 0, keys: [], usedBy: null },
            ]);
        });

        it('names the subresource already using a column', () => {
            const subresources = [
                {
                    _id: 's1',
                    name: 'Authors',
                    path: 'authors',
                    identifier: null,
                },
            ];
            expect(
                getCandidateColumns(columns, lines, subresources)[0].usedBy,
            ).toBe('Authors');
            expect(
                getCandidateColumns(columns, lines, subresources, 's1')[0]
                    .usedBy,
            ).toBeNull();
        });

        it('looks past the lines where the column is empty', () => {
            expect(
                getCandidateColumns(
                    ['authors'],
                    [
                        { authors: '[]' },
                        { authors: '' },
                        { authors: '[{"id":1}]' },
                    ],
                    [],
                ),
            ).toEqual([
                { column: 'authors', count: 1, keys: ['id'], usedBy: null },
            ]);
        });

        it('offers the columns without their keys when there is no line', () => {
            expect(getCandidateColumns(['authors'], [], [])).toEqual([
                { column: 'authors', count: 0, keys: [], usedBy: null },
            ]);
        });
    });

    describe('suggestIdentifier', () => {
        it('picks the first key named like an identifier', () => {
            expect(suggestIdentifier(['name', 'ID'])).toBe('ID');
        });

        it('suggests nothing otherwise', () => {
            expect(suggestIdentifier(['name'])).toBeNull();
        });
    });

    describe('suggestTitle', () => {
        it('picks the first key named like a title', () => {
            expect(suggestTitle(['id', 'fullName'])).toBe('fullName');
        });

        it('suggests nothing otherwise', () => {
            expect(suggestTitle(['id'])).toBeNull();
        });
    });

    describe('getSubresourceFieldBody', () => {
        it('builds a field taking the key of each subresource item', () => {
            expect(
                getSubresourceFieldBody(
                    'name',
                    { _id: 's1', path: 'authors' },
                    2,
                ),
            ).toEqual({
                label: 'name',
                display: true,
                searchable: false,
                classes: [],
                overview: 0,
                position: 2,
                scope: 'document',
                subresourceId: 's1',
                transformers: [
                    {
                        operation: 'COLUMN',
                        args: [
                            {
                                name: 'column',
                                type: 'column',
                                value: 'authors',
                            },
                        ],
                    },
                    { operation: 'PARSE' },
                    {
                        operation: 'GET',
                        args: [{ name: 'path', type: 'string', value: 'name' }],
                    },
                ],
            });
        });
    });
});
