import { toAiSearchTextFields } from './aiSearchTextFields';

const field = (name: string, overrides: object = {}) => ({
    name,
    label: name.toUpperCase(),
    display: true,
    scope: 'document',
    transformers: [{ operation: 'COLUMN' }],
    ...overrides,
});

describe('toAiSearchTextFields', () => {
    it('keeps a displayed field fed by a column, with its label', () => {
        expect(
            toAiSearchTextFields([field('B2m1', { label: 'Résumé' })]),
        ).toEqual([{ name: 'B2m1', label: 'Résumé' }]);
    });

    it('leaves out a field that is not displayed', () => {
        expect(
            toAiSearchTextFields([
                field('hidden', { display: false }),
                field('unset', { display: undefined }),
            ]),
        ).toEqual([]);
    });

    it('leaves out the fields with a fixed or computed value', () => {
        expect(
            toAiSearchTextFields([
                field('html', { transformers: [{ operation: 'VALUE' }] }),
                field('graph', { transformers: [{ operation: 'ROUTINE' }] }),
                field('similar', {
                    transformers: [{ operation: 'PRECOMPUTED' }],
                }),
            ]),
        ).toEqual([]);
    });

    it('leaves out a field whose source the admin does not know', () => {
        expect(
            toAiSearchTextFields([
                field('other', { transformers: [{ operation: 'UPPERCASE' }] }),
            ]),
        ).toEqual([]);
    });

    it('keeps a field whose first operation is CONCAT', () => {
        expect(
            toAiSearchTextFields([
                field('both', {
                    transformers: [{ operation: 'CONCAT' }],
                }),
            ]),
        ).toEqual([{ name: 'both', label: 'BOTH' }]);
    });

    it('leaves out a field with no transformers', () => {
        expect(
            toAiSearchTextFields([
                field('missing', { transformers: undefined }),
                field('empty', { transformers: [] }),
            ]),
        ).toEqual([]);
    });

    it('falls back to the internal name, then the name, for the heading', () => {
        expect(
            toAiSearchTextFields([
                field('ahc1', { label: '', internalName: 'Titre' }),
                field('tzXp', { label: '  ', internalName: undefined }),
            ]),
        ).toEqual([
            { name: 'ahc1', label: 'Titre' },
            { name: 'tzXp', label: 'tzXp' },
        ]);
    });

    it('keeps two fields with the same label', () => {
        expect(
            toAiSearchTextFields([
                field('jLBK', { label: 'Ecole doctorale' }),
                field('KlGQ', { label: 'Ecole doctorale' }),
            ]),
        ).toEqual([
            { name: 'jLBK', label: 'Ecole doctorale' },
            { name: 'KlGQ', label: 'Ecole doctorale' },
        ]);
    });

    it('leaves out a top-level field of another scope', () => {
        expect(
            toAiSearchTextFields([
                field('graphic', { scope: 'graphic' }),
                field('dataset', { scope: 'dataset' }),
                field('collection', { scope: 'collection' }),
            ]).map(({ name }) => name),
        ).toEqual(['collection']);
    });

    it('sends the children of a displayed composite field, even hidden, as the page shows them', () => {
        expect(
            toAiSearchTextFields([
                field('jury', {
                    transformers: [],
                    composedOf: {
                        isComposedOf: true,
                        fields: ['president', 'rapporteurs'],
                    },
                }),
                field('president', { display: false }),
                field('rapporteurs', { display: false }),
            ]).map(({ name }) => name),
        ).toEqual(['president', 'rapporteurs']);
    });

    it('leaves out the children of a hidden composite field, even displayed', () => {
        expect(
            toAiSearchTextFields([
                field('jury', {
                    display: false,
                    composedOf: { isComposedOf: true, fields: ['president'] },
                }),
                field('president'),
            ]),
        ).toEqual([]);
    });

    it('sends the fields completing a displayed field, even hidden, right after it', () => {
        expect(
            toAiSearchTextFields([
                field('title'),
                field('other'),
                field('subtitle', { display: false, completes: 'title' }),
            ]).map(({ name }) => name),
        ).toEqual(['title', 'subtitle', 'other']);
    });

    it('leaves out the fields completing a hidden field, even displayed', () => {
        expect(
            toAiSearchTextFields([
                field('title', { display: false }),
                field('subtitle', { completes: 'title' }),
            ]),
        ).toEqual([]);
    });

    it('goes down nested composite and completing fields, composite children first', () => {
        expect(
            toAiSearchTextFields([
                field('jury', {
                    composedOf: { isComposedOf: true, fields: ['president'] },
                }),
                field('note', { completes: 'jury' }),
                field('president', { display: false }),
                field('affiliation', {
                    display: false,
                    completes: 'president',
                }),
            ]).map(({ name }) => name),
        ).toEqual(['jury', 'president', 'affiliation', 'note']);
    });

    it('checks the source of every child, skips unknown names and stops on a cycle', () => {
        expect(
            toAiSearchTextFields([
                field('root', {
                    composedOf: {
                        isComposedOf: true,
                        fields: ['x', 'html', 'unknown'],
                    },
                }),
                field('x', {
                    composedOf: { isComposedOf: true, fields: ['y'] },
                }),
                field('y', {
                    composedOf: { isComposedOf: true, fields: ['x'] },
                }),
                field('html', { transformers: [{ operation: 'VALUE' }] }),
            ]).map(({ name }) => name),
        ).toEqual(['root', 'x', 'y']);
    });

    it('keeps the order of the fields', () => {
        expect(
            toAiSearchTextFields([field('b'), field('a'), field('c')]).map(
                ({ name }) => name,
            ),
        ).toEqual(['b', 'a', 'c']);
    });
});
