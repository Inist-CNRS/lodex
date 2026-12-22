import {
    answerBodyToText,
    answerToText,
    createSourceNumbering,
    formatSources,
} from './answerToText';

const documents = [
    { uri: 'uid:/aaa', title: 'Titre A' },
    { uri: 'uid:/bbb', title: 'Titre B' },
    { uri: 'uid:/ccc', title: null },
    { uri: 'uid:/ddd', title: '' },
];

const options = {
    toHref: (pathname: string) => `https://site/instance/t1${pathname}`,
    sourcesLabel: 'Sources :',
};

const toText = (content: string) => answerToText(content, documents, options);

describe('answerToText', () => {
    it('copies a plain answer as is', () => {
        expect(toText('Une réponse.')).toBe('Une réponse.');
    });

    it('separates paragraphs with a blank line and drops emphasis marks', () => {
        expect(toText('Un **gras** et *italique*.\n\nSuite `code`.')).toBe(
            'Un gras et italique.\n\nSuite code.',
        );
    });

    it('writes headings as their text', () => {
        expect(toText('## Titre\n\nTexte.')).toBe('Titre\n\nTexte.');
    });

    it('writes bullet and ordered lists, nested lists indented by two spaces', () => {
        expect(toText('- un\n  - sous\n- deux\n\n3. trois\n4. quatre')).toBe(
            '- un\n  - sous\n- deux\n\n3. trois\n4. quatre',
        );
    });

    it('writes nothing for an empty list item, nor a marker on the next block', () => {
        expect(toText('- a\n-\n\nParagraphe après')).toBe(
            '- a\n\nParagraphe après',
        );
    });

    it('keeps the marker of an item that starts with a nested list', () => {
        expect(toText('- - premier\n  - second\n- b')).toBe(
            '- - premier\n  - second\n- b',
        );
    });

    it('writes a bare web address, email or autolink once', () => {
        expect(toText('Voir www.ex.org, a@b.fr ou <https://ex.org/b>.')).toBe(
            'Voir www.ex.org, a@b.fr ou https://ex.org/b.',
        );
    });

    it('keeps the lines of a paragraph', () => {
        expect(toText('ligne un\nligne deux')).toBe('ligne un\nligne deux');
    });

    it('writes a link as its text and url, a bare url once', () => {
        expect(
            toText('Voir [le site](https://ex.org) ou https://ex.org/b.'),
        ).toBe('Voir le site (https://ex.org) ou https://ex.org/b.');
    });

    it('numbers a citation and lists it under the sources', () => {
        expect(toText('Texte [uid:/aaa].')).toBe(
            'Texte [1].\n\nSources :\n[1] Titre A — https://site/instance/t1/uid:/aaa',
        );
    });

    it('keeps the number of a resource cited again, alone or in a group', () => {
        expect(
            toText(
                'Un [uid:/bbb]. Deux [uid:/aaa] [uid:/bbb]. Trois [uid:/bbb, uid:/bbb].',
            ),
        ).toBe(
            'Un [1]. Deux [2, 1]. Trois [1].\n\nSources :\n[1] Titre B — https://site/instance/t1/uid:/bbb\n[2] Titre A — https://site/instance/t1/uid:/aaa',
        );
    });

    it('lists an untitled resource by its url only (null or empty title)', () => {
        expect(toText('X [uid:/ccc] [uid:/ddd].')).toBe(
            'X [1, 2].\n\nSources :\n[1] https://site/instance/t1/uid:/ccc\n[2] https://site/instance/t1/uid:/ddd',
        );
    });

    it('copies a marker citing an unknown resource as written', () => {
        expect(toText('X [uid:/zzz].')).toBe('X [uid:/zzz].');
    });

    it('numbers the citations of a list item', () => {
        expect(toText('- un [uid:/aaa]\n- deux')).toBe(
            '- un [1]\n- deux\n\nSources :\n[1] Titre A — https://site/instance/t1/uid:/aaa',
        );
    });

    it('keeps a formula as its LaTeX source', () => {
        expect(toText('Si $x \\ge 1$ alors\n\n$$y = 2$$')).toBe(
            'Si $x \\ge 1$ alors\n\n$$y = 2$$',
        );
    });

    it('writes a table one row per line, its cells separated by " | "', () => {
        expect(
            toText('| A | B |\n|---|---|\n| 1 [uid:/aaa] | 2 |\n\nFin.'),
        ).toBe(
            'A | B\n1 [1] | 2\n\nFin.\n\nSources :\n[1] Titre A — https://site/instance/t1/uid:/aaa',
        );
    });

    it('keeps the text of a code block', () => {
        expect(toText('```\nconst a = 1;\n```')).toBe('const a = 1;');
    });
});

describe('answerBodyToText', () => {
    it('continues the numbering of earlier answers and writes no source list', () => {
        const numbering = createSourceNumbering();
        const first = answerBodyToText('A [uid:/aaa].', documents, numbering);
        const second = answerBodyToText(
            'B [uid:/bbb] et A [uid:/aaa].',
            documents,
            numbering,
        );
        expect(first).toBe('A [1].');
        expect(second).toBe('B [2] et A [1].');
        expect(numbering.cited.map(({ uri }) => uri)).toEqual([
            'uid:/aaa',
            'uid:/bbb',
        ]);
    });
});

describe('formatSources', () => {
    it('lists the sources under their label as the copy does', () => {
        expect(
            formatSources(
                [documents[0], documents[2]],
                'Sources :',
                options.toHref,
            ),
        ).toBe(
            'Sources :\n[1] Titre A — https://site/instance/t1/uid:/aaa\n[2] https://site/instance/t1/uid:/ccc',
        );
    });
});
