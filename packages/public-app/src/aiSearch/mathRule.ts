import katex from 'katex';

// The RAG writes formulas in LaTeX: $\ge 1\text{ UA}$, $$…$$, \(…\), \[…\]
const DELIMITERS = [
    { open: '$$', close: '$$', display: true },
    { open: '\\[', close: '\\]', display: true },
    { open: '\\(', close: '\\)', display: false },
    { open: '$', close: '$', display: false },
];

type MathToken = { content: string; info: string };
type StateInline = {
    src: string;
    pos: number;
    posMax: number;
    push: (type: string, tag: string, nesting: number) => MathToken;
};

const isSpace = (char: string | undefined) => !char || /\s/.test(char);

// a lone $ is a formula only when it hugs its content and is not followed by
// a digit: "$x^2$" is one, "between $5 and $10" is not
const isInlineDollar = (src: string, start: number, end: number) =>
    !isSpace(src[start]) &&
    !isSpace(src[end - 1]) &&
    !/\d/.test(src[end + 1] ?? '') &&
    !src.slice(start, end).includes('\n');

/** markdown-it inline rule: a formula becomes a `math` token. */
export const mathRule = (state: StateInline, silent: boolean) => {
    for (const { open, close, display } of DELIMITERS) {
        if (!state.src.startsWith(open, state.pos)) {
            continue;
        }
        const start = state.pos + open.length;
        const end = state.src.indexOf(close, start);
        if (end === -1 || end === start || end > state.posMax) {
            return false;
        }
        if (open === '$' && !isInlineDollar(state.src, start, end)) {
            return false;
        }
        if (!silent) {
            const token = state.push('math', '', 0);
            token.content = state.src.slice(start, end);
            token.info = display ? 'display' : '';
        }
        state.pos = end + close.length;
        return true;
    }
    return false;
};

/**
 * MathML, rendered by the browsers themselves: no stylesheet to load, and
 * safe (KaTeX escapes the text and `trust: false` refuses links and HTML).
 * An invalid formula is shown as written, in the error color.
 */
export const renderMath = (tokens: MathToken[], idx: number) =>
    katex
        .renderToString(tokens[idx].content, {
            displayMode: tokens[idx].info === 'display',
            output: 'mathml',
            throwOnError: false,
            strict: 'ignore',
            trust: false,
        })
        // browsers trim the spaces of a MathML text: "1\text{ UA}" would read "1UA"
        .replace(
            /<mtext>([^<]*)<\/mtext>/g,
            (_match, text: string) =>
                `<mtext>${text.replace(/^ +| +$/g, (spaces) => '\u00a0'.repeat(spaces.length))}</mtext>`,
        );
