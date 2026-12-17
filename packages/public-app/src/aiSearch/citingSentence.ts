const BLOCK = 'p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6';
// text that never ends a sentence: the chips, and the formulas ("3.5")
const SKIPPED = '.ai-search-citation, .ai-search-citation-more, math';
const ENDS = '.!?…';
const isSpace = (character: string) => /\s/.test(character);

// where the sentence ending at `text`'s end starts
const sentenceStart = (text: string) => {
    let end = text.length;
    while (end > 0 && isSpace(text[end - 1])) end--;
    // the cited sentence's own end, before its chip: `… claim. [uri]`
    while (end > 0 && ENDS.includes(text[end - 1])) end--;
    let start = 0;
    for (let i = end - 1; i > 0; i--) {
        if (isSpace(text[i]) && ENDS.includes(text[i - 1])) {
            start = i;
            break;
        }
    }
    while (start < end && isSpace(text[start])) start++;
    return start;
};

// the "+N" of the chip's group, right after the chip
const moreOf = (chip: Element) => {
    const next = chip.nextElementSibling;
    return next?.classList.contains('ai-search-citation-more') &&
        next.getAttribute('data-citation') ===
            chip.getAttribute('data-citation')
        ? next
        : null;
};

/**
 * The sentence a citation chip cites, as written before it in its paragraph
 * (or list item, cell…): from the previous sentence end to the chip, and its
 * "+N". An abbreviation ("M. Dupont") may cut it short.
 */
export const citingSentence = (chip: Element): Range => {
    const block = chip.closest(BLOCK) ?? chip.parentElement ?? chip;
    const range = document.createRange();
    range.setEndAfter(moreOf(chip) ?? chip);

    const nodes: Text[] = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (
            !(
                node.compareDocumentPosition(chip) &
                Node.DOCUMENT_POSITION_FOLLOWING
            )
        ) {
            break;
        }
        if (!node.parentElement?.closest(SKIPPED)) {
            nodes.push(node as Text);
        }
    }

    let offset = sentenceStart(nodes.map(({ data }) => data).join(''));
    for (const node of nodes) {
        if (offset < node.length) {
            range.setStart(node, offset);
            return range;
        }
        offset -= node.length;
    }
    // nothing written before the chip but spaces
    range.setStartBefore(chip);
    return range;
};
