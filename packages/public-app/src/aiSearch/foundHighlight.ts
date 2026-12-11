import { wordRanges } from './discussionSearch';

// styled by `::highlight(ai-search-found)`
export const FOUND_HIGHLIGHT_NAME = 'ai-search-found';

// not searched (see messageSearchText): not highlighted either
const NOT_SEARCHED = '.ai-search-citation, .ai-search-citation-more, .katex';

// the parts of the message holding the searched words, in reading order
const foundRanges = (element: HTMLElement, words: string[]) => {
    const ranges: Range[] = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node as Text;
        if (text.parentElement?.closest(NOT_SEARCHED)) {
            continue;
        }
        // a word cut by a tag (half of it in bold) is not found: rare
        wordRanges(text.data, words).forEach(({ start, end }) => {
            const range = document.createRange();
            range.setStart(text, start);
            range.setEnd(text, end);
            ranges.push(range);
        });
    }
    return ranges;
};

/**
 * Highlights the searched words in a message, with the CSS Custom Highlight
 * API when the browser has it, and returns the first one found, to scroll to
 * it (null when none is found). `paintFound(null, [])` removes the highlight.
 */
export const paintFound = (
    element: HTMLElement | null,
    words: string[],
): Range | null => {
    const ranges = element ? foundRanges(element, words) : [];
    const { CSS, Highlight } = globalThis as any;
    if (CSS?.highlights && Highlight) {
        if (ranges.length) {
            CSS.highlights.set(FOUND_HIGHLIGHT_NAME, new Highlight(...ranges));
        } else {
            CSS.highlights.delete(FOUND_HIGHLIGHT_NAME);
        }
    }
    return ranges[0] ?? null;
};
