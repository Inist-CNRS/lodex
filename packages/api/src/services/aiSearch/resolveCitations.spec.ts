import { resolveCitations } from './resolveCitations';

const ONE = { uri: 'uid:/1', title: 'One', ref: '1' };
const OLD = { uri: 'uid:/old', title: 'Old', ref: '7' };

describe('resolveCitations', () => {
    const resolve = ({
        answer,
        documents = [ONE],
        previousDocuments = [],
        found = [],
    }: {
        answer: string;
        documents?: (typeof ONE)[];
        previousDocuments?: (typeof ONE)[];
        found?: { uri: string; title: string | null }[];
    }) => {
        const findPublished = jest.fn(async (uris: string[]) =>
            found.filter(({ uri }) => uris.includes(uri)),
        );
        return {
            findPublished,
            result: resolveCitations({
                answer,
                documents,
                previousDocuments,
                findPublished,
            }),
        };
    };

    it('leaves an answer whose citations are all known untouched', async () => {
        const answer = 'A **[uid:/1]**, B [uid:/1; uid:/1].';
        const { findPublished, result } = resolve({ answer });

        expect(await result).toEqual({ answer, documents: [ONE] });
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('adds a document of an earlier answer', async () => {
        const answer = 'A [uid:/1] B [uid:/old].';
        const { findPublished, result } = resolve({
            answer,
            previousDocuments: [OLD],
        });

        expect(await result).toEqual({ answer, documents: [ONE, OLD] });
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('adds a resource of the published dataset', async () => {
        const answer = 'A [uid:/pub].';
        const { findPublished, result } = resolve({
            answer,
            found: [{ uri: 'uid:/pub', title: 'Pub' }],
        });

        expect(await result).toEqual({
            answer,
            documents: [ONE, { uri: 'uid:/pub', title: 'Pub' }],
        });
        expect(findPublished).toHaveBeenCalledTimes(1);
        expect(findPublished).toHaveBeenCalledWith(['uid:/pub']);
    });

    it('adds the found documents in the order of their first citation', async () => {
        const answer = 'A [uid:/pub] B [uid:/old] C [uid:/pub].';
        const { result } = resolve({
            answer,
            previousDocuments: [OLD],
            found: [{ uri: 'uid:/pub', title: 'Pub' }],
        });

        expect((await result).documents).toEqual([
            ONE,
            { uri: 'uid:/pub', title: 'Pub' },
            OLD,
        ]);
    });

    it('prefers the document of an earlier answer over the dataset', async () => {
        const { findPublished, result } = resolve({
            answer: 'A [uid:/old].',
            previousDocuments: [OLD],
            found: [{ uri: 'uid:/old', title: 'From the dataset' }],
        });

        expect((await result).documents).toEqual([ONE, OLD]);
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('removes an unknown marker with the space before it', async () => {
        const { result } = resolve({ answer: 'Voir ceci [uid:/x].' });

        expect(await result).toEqual({
            answer: 'Voir ceci.',
            documents: [ONE],
        });
    });

    it('keeps the known uris of a group', async () => {
        const { result } = resolve({ answer: 'A [uid:/1, uid:/x] b' });

        expect((await result).answer).toBe('A [uid:/1] b');
    });

    it('looks up a uri cited twice once and removes both markers', async () => {
        const { findPublished, result } = resolve({
            answer: 'a [uid:/x] b [uid:/x]',
        });

        expect((await result).answer).toBe('a b');
        expect(findPublished).toHaveBeenCalledTimes(1);
        expect(findPublished).toHaveBeenCalledWith(['uid:/x']);
    });

    it('leaves bracketed text that is not a citation', async () => {
        const answer = 'See [voir ci-dessous] and [1].';
        const { findPublished, result } = resolve({ answer });

        expect((await result).answer).toBe(answer);
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('leaves a markdown link whose text is a url', async () => {
        const answer =
            'Voir [https://a.b/c](https://a.b/c) ou [mailto:x@y.z](mailto:x@y.z).';
        const { findPublished, result } = resolve({ answer });

        expect((await result).answer).toBe(answer);
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('removes the emphasis around an unknown marker', async () => {
        const { result } = resolve({
            answer: 'A **[uid:/x]**. B *[uid:/x]*, C __[uid:/x]__',
        });

        expect((await result).answer).toBe('A. B, C');
    });

    it('keeps the emphasis around the known uris of a group', async () => {
        const { result } = resolve({ answer: 'A **[uid:/1, uid:/x]**.' });

        expect((await result).answer).toBe('A **[uid:/1]**.');
    });

    it('leaves a reference link whose text is a url', async () => {
        const answer = 'Voir [https://a.b/c][1].\n\n[1]: https://a.b/c';
        const { findPublished, result } = resolve({ answer });

        expect((await result).answer).toBe(answer);
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('leaves bracketed text whose scheme is not the one of the documents', async () => {
        const answer = 'A [fr:Paris] B [uid:/x].';
        const { findPublished, result } = resolve({ answer });

        expect((await result).answer).toBe('A [fr:Paris] B.');
        expect(findPublished).toHaveBeenCalledWith(['uid:/x']);
    });

    it('takes the schemes of the earlier answers into account', async () => {
        const { result } = resolve({
            answer: 'A [ark:/1/x].',
            documents: [],
            previousDocuments: [{ uri: 'ark:/1/y', title: 'Y', ref: '1' }],
        });

        expect((await result).answer).toBe('A.');
    });

    it.each([
        ['a code span', 'Use `values[i:j]` or ``a [uid:/x] b``.'],
        [
            'a code block',
            'Code:\n\n```\nvalues[uid:/x]\n```\n\n~~~\n[uid:/x]\n~~~',
        ],
        ['a display formula', 'So \\[x:y\\] and $$[a:b]$$.'],
        ['an inline formula', 'So \\([a:b]\\) and $[uid:/x]$.'],
    ])('leaves the brackets of %s', async (_, answer) => {
        const { findPublished, result } = resolve({ answer });

        expect((await result).answer).toBe(answer);
        expect(findPublished).not.toHaveBeenCalled();
    });

    it('still resolves the citations around code and formulas', async () => {
        const { result } = resolve({
            answer: 'A `[uid:/x]` [uid:/x] $y$ [uid:/x].',
        });

        expect((await result).answer).toBe('A `[uid:/x]` $y$.');
    });

    it.each([
        ['Budget: $5M [uid:/x], versus $3M.', 'Budget: $5M, versus $3M.'],
        ['between $5 and $10 [uid:/x]', 'between $5 and $10'],
        ['so $x [uid:/x] $ y', 'so $x $ y'],
    ])(
        'resolves the citations between dollars that are no formula: %s',
        async (answer, expected) => {
            const { result } = resolve({ answer });

            expect((await result).answer).toBe(expected);
        },
    );

    it('resolves markers written back to back', async () => {
        const { result } = resolve({
            answer: 'A [uid:/old][uid:/1]. B [uid:/x][uid:/1].',
            previousDocuments: [OLD],
        });

        expect(await result).toEqual({
            answer: 'A [uid:/old][uid:/1]. B[uid:/1].',
            documents: [ONE, OLD],
        });
    });

    it.each([
        ['a stray backtick', 'l`exemple.\n\nVoir [uid:/x].\n\nOu `code`'],
        ['a stray $$', '$$a\n\nVoir [uid:/x].\n\n$$'],
        ['a stray \\[', '\\[a\n\nVoir [uid:/x].\n\n\\]'],
    ])('does not let %s hide the next paragraphs', async (_, answer) => {
        const { result } = resolve({ answer });

        expect((await result).answer).not.toContain('[uid:/x]');
    });

    it('lets a code block span blank lines', async () => {
        const answer = '```\na\n\n[uid:/x]\n```';
        const { result } = resolve({ answer });

        expect((await result).answer).toBe(answer);
    });

    it('rejects when the lookup fails', async () => {
        const failing = jest.fn().mockRejectedValue(new Error('db'));

        await expect(
            resolveCitations({
                answer: 'A [uid:/x]',
                documents: [ONE],
                previousDocuments: [],
                findPublished: failing,
            }),
        ).rejects.toThrow('db');
    });
});
