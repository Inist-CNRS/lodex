import { renderAnswer } from './renderAnswer';

const documents = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/ccc', title: 'Culture du blé' },
];

describe('renderAnswer', () => {
    it('renders markdown lists and paragraphs', () => {
        const html = renderAnswer('First paragraph\n\n- one\n- two', []);
        expect(html).toContain('<p>First paragraph</p>');
        expect(html).toContain('<ul>');
        expect(html).toContain('<li>one</li>');
    });

    it('escapes HTML in the answer', () => {
        const html = renderAnswer('<script>alert(1)</script>', documents);
        expect(html).not.toContain('<script');
        expect(html).toContain('&lt;script&gt;');
    });

    it('escapes HTML in the document titles', () => {
        const html = renderAnswer('Text [uid:/x].', [
            { uri: 'uid:/x', title: '"><img src=x onerror=alert(1)>' },
        ]);
        expect(html).not.toContain('<img');
        expect(html).toContain('&lt;img');
    });

    it('turns a citation marker into a chip with the document title', () => {
        const html = renderAnswer('Une réponse [uid:/aaa].', documents);
        expect(html).toContain(
            '<span class="ai-search-citation" title="Interruption volontaire de grossesse">Interruption volonta…</span>',
        );
        expect(html).not.toContain('[uid:/aaa]');
    });

    it('never cuts an emoji in two in a chip', () => {
        const html = renderAnswer('[uid:/emoji]', [
            { uri: 'uid:/emoji', title: `${'a'.repeat(19)}🪐 Saturne` },
        ]);
        expect(html).toContain(`>${'a'.repeat(19)}🪐…</span>`);
    });

    it('renders a real RAG answer', () => {
        const html = renderAnswer(
            "Comme Jupiter, Saturne est également une géante gazeuse [uid:/bbb]. Cependant, elle présente une densité inférieure à celle de l'eau [uid:/bbb].",
            documents,
        );
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(2);
        expect(html).toContain('Les anneaux de Satur…');
    });

    it('shows the raw marker when no document matches', () => {
        const html = renderAnswer('Unknown [uid:/zzz] here', documents);
        expect(html).toContain('[uid:/zzz]');
        expect(html).not.toContain('ai-search-citation');
    });

    it('groups consecutive markers into one chip and +N', () => {
        const html = renderAnswer('Text [uid:/aaa] [uid:/bbb] [ark:/1/x].', [
            ...documents,
            { uri: 'ark:/1/x', title: 'Third' },
        ]);
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(1);
        expect(html).toContain(
            '<span class="ai-search-citation-more">+2</span>',
        );
    });

    it('turns a marker listing several uris into one chip and +N', () => {
        const html = renderAnswer(
            'Text [uid:/aaa, uid:/bbb] then [uid:/bbb;uid:/zzz, uid:/ccc].',
            documents,
        );
        expect(html.match(/class="ai-search-citation"/g)).toHaveLength(2);
        expect(html).toContain('>Interruption volonta…</span>');
        expect(html).toContain('>Les anneaux de Satur…</span>');
        // the unknown uri is not counted
        expect(html.match(/ai-search-citation-more">\+1</g)).toHaveLength(2);
        expect(html).not.toContain('uid:/');
    });

    it('shows a marker as written when none of its uris matches', () => {
        const html = renderAnswer('Text [uid:/yyy, uid:/zzz].', documents);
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
            );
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
            );
            expect(html.match(/<math/g)).toHaveLength(3);
            expect(html.match(/display="block"/g)).toHaveLength(2);
        });

        it('leaves amounts in dollars alone', () => {
            const html = renderAnswer('Entre $5 et $10, ou 5 $ .', documents);
            expect(html).not.toContain('<math');
            expect(html).toContain('Entre $5 et $10');
        });

        it('shows an unfinished formula as written (while typing)', () => {
            const html = renderAnswer('Pour ($\\ge 1\\text{', documents);
            expect(html).not.toContain('<math');
            expect(html).toContain('$\\ge 1\\text{');
        });

        it('never renders HTML or links from a formula', () => {
            const html = renderAnswer(
                '$\\href{javascript:alert(1)}{x}$ $<img src=x onerror=alert(1)>$',
                documents,
            );
            expect(html).not.toMatch(/<a\b|href=/);
            expect(html).not.toContain('<img');
            expect(shown(html)).not.toContain('javascript:');
        });

        it('keeps the citations next to a formula', () => {
            const html = renderAnswer(
                'Au-delà de $1\\text{ UA}$ [uid:/aaa].',
                documents,
            );
            expect(html).toContain('<math');
            expect(html).toContain('class="ai-search-citation"');
        });
    });

    it('falls back to the uri when the document has no title', () => {
        const html = renderAnswer('Text [uid:/x].', [
            { uri: 'uid:/x', title: null },
        ]);
        expect(html).toContain('title="uid:/x"');
        expect(html).toContain('>uid:/x</span>');
    });

    it('does not count a repeated uri in +N', () => {
        const html = renderAnswer(
            'Text [uid:/aaa] [uid:/aaa] [uid:/bbb].',
            documents,
        );
        expect(html).toContain('+1</span>');
        expect(html).not.toContain('+2');
    });

    it('opens links in a new tab', () => {
        const html = renderAnswer(
            'See [site](https://example.org) and https://example.com',
            [],
        );
        expect(
            html.match(/target="_blank" rel="noopener noreferrer"/g),
        ).toHaveLength(2);
    });

    it('does not render markdown images', () => {
        const html = renderAnswer('Look ![x](https://evil/?q=1)', []);
        expect(html).not.toContain('<img');
    });
});
