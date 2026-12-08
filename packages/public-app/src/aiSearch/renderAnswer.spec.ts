import { renderAnswer } from './renderAnswer';

const documents = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/ccc', title: 'Culture du blé' },
];

describe('renderAnswer', () => {
    it('renders markdown lists and paragraphs', () => {
        const html = renderAnswer('First paragraph\n\n- one\n- two', []).html;
        expect(html).toContain('<p>First paragraph</p>');
        expect(html).toContain('<ul>');
        expect(html).toContain('<li>one</li>');
    });

    it('escapes HTML in the answer', () => {
        const html = renderAnswer('<script>alert(1)</script>', documents).html;
        expect(html).not.toContain('<script');
        expect(html).toContain('&lt;script&gt;');
    });

    it('escapes HTML in the document titles', () => {
        const html = renderAnswer('Text [uid:/x].', [
            { uri: 'uid:/x', title: '"><img src=x onerror=alert(1)>' },
        ]).html;
        expect(html).not.toContain('<img');
        expect(html).toContain('&lt;img');
    });

    it('turns a citation marker into a chip with the document title', () => {
        const html = renderAnswer('Une réponse [uid:/aaa].', documents).html;
        expect(html).toContain('>Interruption volonta…</a>');
        expect(html).not.toContain('[uid:/aaa]');
    });

    it('never cuts an emoji in two in a chip', () => {
        const html = renderAnswer('[uid:/emoji]', [
            { uri: 'uid:/emoji', title: `${'a'.repeat(19)}🪐 Saturne` },
        ]).html;
        expect(html).toContain(`>${'a'.repeat(19)}🪐…</a>`);
    });

    it('renders a real RAG answer', () => {
        const html = renderAnswer(
            "Comme Jupiter, Saturne est également une géante gazeuse [uid:/bbb]. Cependant, elle présente une densité inférieure à celle de l'eau [uid:/bbb].",
            documents,
        ).html;
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(2);
        expect(html).toContain('Les anneaux de Satur…');
    });

    it('shows the raw marker when no document matches', () => {
        const html = renderAnswer('Unknown [uid:/zzz] here', documents).html;
        expect(html).toContain('[uid:/zzz]');
        expect(html).not.toContain('ai-search-citation');
    });

    it('groups consecutive markers into one chip and +N', () => {
        const html = renderAnswer('Text [uid:/aaa] [uid:/bbb] [ark:/1/x].', [
            ...documents,
            { uri: 'ark:/1/x', title: 'Third' },
        ]).html;
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(1);
        expect(html).toContain(
            '<span class="ai-search-citation-more" data-citation="0" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" aria-label="Show the 3 cited sources">+2</span>',
        );
    });

    it('turns a marker listing several uris into one chip and +N', () => {
        const html = renderAnswer(
            'Text [uid:/aaa, uid:/bbb] then [uid:/bbb;uid:/zzz, uid:/ccc].',
            documents,
        ).html;
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(2);
        expect(html).toContain('>Interruption volonta…</a>');
        expect(html).toContain('>Les anneaux de Satur…</a>');
        // the unknown uri is not counted
        expect(html.match(/>\+1<\/span>/g)).toHaveLength(2);
        expect(html).not.toContain('[uid:/');
    });

    it('shows a marker as written when none of its uris matches', () => {
        const html = renderAnswer('Text [uid:/yyy, uid:/zzz].', documents).html;
        expect(html).toContain('[uid:/yyy, uid:/zzz]');
    });

    describe('formulas', () => {
        // what is shown: KaTeX keeps the source in a hidden <annotation>
        const shown = (html: string) =>
            html.replace(/<annotation[^>]*>.*?<\/annotation>/g, '');

        it('renders an inline LaTeX formula as MathML', () => {
            const html = renderAnswer(
                'Pour les périodes longues ($\\ge 1\\text{ UA}$), le SO$_2$.',
                documents,
            ).html;
            expect(html.match(/<math/g)).toHaveLength(2);
            expect(html).toContain('≥');
            // the space of \\text{ UA} is kept
            expect(html).toContain('<mtext>\u00a0UA</mtext>');
            expect(shown(html)).not.toContain('$');
            expect(shown(html)).not.toContain('\\text');
        });

        it('renders \\( \\) and display formulas', () => {
            const html = renderAnswer(
                'Soit \\(E = mc^2\\).\n\n$$a^2 + b^2 = c^2$$\n\n\\[x\\]',
                documents,
            ).html;
            expect(html.match(/<math/g)).toHaveLength(3);
            expect(html.match(/display="block"/g)).toHaveLength(2);
        });

        it('leaves amounts in dollars alone', () => {
            const html = renderAnswer(
                'Entre $5 et $10, ou 5 $ .',
                documents,
            ).html;
            expect(html).not.toContain('<math');
            expect(html).toContain('Entre $5 et $10');
        });

        it('shows an unfinished formula as written (while typing)', () => {
            const html = renderAnswer('Pour ($\\ge 1\\text{', documents).html;
            expect(html).not.toContain('<math');
            expect(html).toContain('$\\ge 1\\text{');
        });

        it('never renders HTML or links from a formula', () => {
            const html = renderAnswer(
                '$\\href{javascript:alert(1)}{x}$ $<img src=x onerror=alert(1)>$',
                documents,
            ).html;
            expect(html).not.toMatch(/<a\b|href=/);
            expect(html).not.toContain('<img');
            expect(shown(html)).not.toContain('javascript:');
        });

        it('keeps the citations next to a formula', () => {
            const html = renderAnswer(
                'Au-delà de $1\\text{ UA}$ [uid:/aaa].',
                documents,
            ).html;
            expect(html).toContain('<math');
            expect(html).toContain('class="ai-search-citation"');
        });
    });

    it('falls back to the uri when the document has no title', () => {
        const html = renderAnswer('Text [uid:/x].', [
            { uri: 'uid:/x', title: null },
        ]).html;
        expect(html).not.toContain('title=');
        expect(html).toContain('>uid:/x</a>');
    });

    it('does not count a repeated uri in +N', () => {
        const html = renderAnswer(
            'Text [uid:/aaa] [uid:/aaa] [uid:/bbb].',
            documents,
        ).html;
        expect(html).toContain('+1</span>');
        expect(html).not.toContain('+2');
    });

    it('opens links in a new tab', () => {
        const html = renderAnswer(
            'See [site](https://example.org) and https://example.com',
            [],
        ).html;
        expect(
            html.match(/target="_blank" rel="noopener noreferrer"/g),
        ).toHaveLength(2);
    });

    it('links a chip to the resource, in a new tab', () => {
        const { html } = renderAnswer('Une réponse [uid:/aaa].', documents);
        expect(html).toContain(
            '<a class="ai-search-citation" href="/uid:/aaa" target="_blank" rel="noopener noreferrer" aria-label="Interruption volontaire de grossesse" data-citation="0" data-cites="uid:/aaa">Interruption volonta…</a>',
        );
    });

    it('prefixes the link with toHref', () => {
        const { html } = renderAnswer(
            '[ark:/1/x]',
            [{ uri: 'ark:/1/x', title: 'X' }],
            { toHref: (path) => `/instance/t1${path}` },
        );
        expect(html).toContain('href="/instance/t1/ark:/1/x"');
    });

    it('encodes the uid in the link', () => {
        const { html } = renderAnswer('[uid:/é]', [
            { uri: 'uid:/é', title: 'A' },
        ]);
        expect(html).toContain('href="/uid:/%C3%A9"');
    });

    it('returns the documents of each chip, deduped, in order', () => {
        const { citations } = renderAnswer(
            'A [uid:/aaa] [uid:/aaa] [uid:/bbb]. B [uid:/ccc].',
            documents,
        );
        expect(citations.map((group) => group.map(({ uri }) => uri))).toEqual([
            ['uid:/aaa', 'uid:/bbb'],
            ['uid:/ccc'],
        ]);
    });

    it('numbers the chips in order', () => {
        const { html } = renderAnswer('A [uid:/aaa]. B [uid:/ccc].', documents);
        expect(html).toContain(
            'data-citation="0" data-cites="uid:/aaa">Interruption',
        );
        expect(html).toContain(
            'data-citation="1" data-cites="uid:/ccc">Culture du blé',
        );
    });

    it('marks "+N" as a button tied to its chip, labelled with the number of sources', () => {
        const { html } = renderAnswer('[uid:/aaa] [uid:/bbb]', documents, {
            moreLabel: (count) => `Afficher les ${count} sources citées`,
        });
        expect(html).toContain(
            '<span class="ai-search-citation-more" data-citation="0" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" aria-label="Afficher les 2 sources citées">+1</span>',
        );
    });

    it('names a shortened chip after the full title', () => {
        const { html } = renderAnswer('[uid:/aaa]', documents);
        expect(html).toContain(
            'aria-label="Interruption volontaire de grossesse" data-citation="0" data-cites="uid:/aaa">Interruption volonta…</a>',
        );
    });

    it('adds no name to a chip that shows the whole title', () => {
        const { html } = renderAnswer('[uid:/ccc]', documents);
        expect(html).not.toContain('aria-label');
    });

    it('returns no citations when no marker matches', () => {
        expect(renderAnswer('Unknown [uid:/zzz]', documents).citations).toEqual(
            [],
        );
    });

    it('escapes a hostile uri in the link', () => {
        const { html } = renderAnswer('[ark:/1/"onmouseover=alert(1)]', [
            { uri: 'ark:/1/"onmouseover=alert(1)', title: 'X' },
        ]);
        expect(html).toContain('data-citation="0"');
        expect(html).not.toContain('"onmouseover');
        expect(html).toContain('&quot;onmouseover');
    });

    it('does not render markdown images', () => {
        const html = renderAnswer('Look ![x](https://evil/?q=1)', []).html;
        expect(html).not.toContain('<img');
    });

    it('lists the uri of a single citation on its chip', () => {
        const { html } = renderAnswer('A [uid:/aaa].', documents);
        expect(html).toContain('data-cites="uid:/aaa"');
    });

    it('lists every uri of a group on its chip', () => {
        const { html } = renderAnswer(
            'A [uid:/aaa] [uid:/bbb, uid:/ccc].',
            documents,
        );
        expect(html).toContain('data-cites="uid:/aaa uid:/bbb uid:/ccc"');
        expect(html.match(/data-cites=/g)).toHaveLength(1);
    });

    it('escapes the uris on the chip', () => {
        const { html } = renderAnswer('A [uid:/a"b].', [
            { uri: 'uid:/a"b', title: 'X' },
        ]);
        expect(html).toContain('data-cites="uid:/a&quot;b"');
    });
});
