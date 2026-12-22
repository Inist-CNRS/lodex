import { FOUND_HIGHLIGHT_NAME, paintFound } from './foundHighlight';

// the CSS Custom Highlight API, which jsdom lacks
class FakeHighlight {
    ranges: Range[];
    constructor(...ranges: Range[]) {
        this.ranges = ranges;
    }
}
const registry = new Map<string, FakeHighlight>();

const message = (html: string) => {
    const element = document.createElement('div');
    element.innerHTML = html;
    document.body.appendChild(element);
    return element;
};

const painted = () =>
    (registry.get(FOUND_HIGHLIGHT_NAME)?.ranges ?? []).map(String);

describe('paintFound', () => {
    beforeEach(() => {
        registry.clear();
        (globalThis as any).Highlight = FakeHighlight;
        (globalThis as any).CSS = { highlights: registry };
    });
    afterEach(() => {
        delete (globalThis as any).Highlight;
        delete (globalThis as any).CSS;
        document.body.innerHTML = '';
    });

    it('highlights the words found in the message, and only them', () => {
        const element = message(
            '<p>Les <em>élèves</em> et un ÉLÈVE</p><p>rien ici</p>',
        );

        paintFound(element, ['eleve']);

        expect(painted()).toEqual(['élève', 'ÉLÈVE']);
    });

    it('leaves out the citations and the formulas, which are not searched', () => {
        const element = message(
            '<p>Saturn <span class="ai-search-citation">Saturn rings</span>' +
                ' <span class="katex">saturn</span></p>',
        );

        paintFound(element, ['saturn']);

        expect(painted()).toEqual(['Saturn']);
    });

    it('returns the first word found, to scroll to it', () => {
        const element = message('<p>one</p><p>two <strong>Rings</strong></p>');

        expect(String(paintFound(element, ['rings']))).toBe('Rings');
    });

    it('removes the highlight', () => {
        paintFound(message('<p>rings</p>'), ['rings']);

        paintFound(null, []);

        expect(registry.has(FOUND_HIGHLIGHT_NAME)).toBe(false);
    });

    it('still finds the first word without the API', () => {
        delete (globalThis as any).Highlight;
        const element = message('<p>the rings</p>');

        expect(String(paintFound(element, ['rings']))).toBe('rings');
    });
});
