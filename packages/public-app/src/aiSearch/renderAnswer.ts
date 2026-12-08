// @ts-expect-error TS7016
import MarkdownIt from 'markdown-it';
import type { AiSearchDocument } from '@lodex/common';
import { mathRule, renderMath } from './mathRule';

const TITLE_MAX_LENGTH = 20;

// a citation marker, matched at the parser's position: `[<uri>]`, or
// several uris in one marker: `[<uri>, <uri>]`
const URI = '[a-z][\\w+.-]*:[^[\\],;\\s]+';
const STICKY_CITATION = new RegExp(
    `\\[(${URI}(?:\\s*[,;]\\s*${URI})*)\\]`,
    'y',
);

const findDocument = (documents: AiSearchDocument[], uri: string) =>
    documents.find((document) => document.uri === uri);

// the documents cited by the marker at `pos`, or null when there is no
// marker there or it cites none of the documents (then shown as written)
const citedAt = (src: string, pos: number, documents: AiSearchDocument[]) => {
    STICKY_CITATION.lastIndex = pos;
    const match = STICKY_CITATION.exec(src);
    if (!match) {
        return null;
    }
    const cited = match[1]
        .split(/\s*[,;]\s*/)
        .map((uri) => findDocument(documents, uri))
        .filter((document): document is AiSearchDocument => !!document);
    return cited.length ? { cited, length: match[0].length } : null;
};

type Meta = { title: string; more: number };
type Token = { meta: Meta; attrSet: (name: string, value: string) => void };
type StateInline = {
    src: string;
    pos: number;
    env?: { documents?: AiSearchDocument[] };
    push: (type: string, tag: string, nesting: number) => Token;
};

const citationRule = (state: StateInline, silent: boolean) => {
    if (state.src.charCodeAt(state.pos) !== 0x5b /* [ */) {
        return false;
    }
    const documents: AiSearchDocument[] = state.env?.documents ?? [];
    const first = citedAt(state.src, state.pos, documents);
    if (!first) {
        return false;
    }

    // consecutive markers (only spaces between) are grouped
    let end = state.pos + first.length;
    const cited = new Set(first.cited.map(({ uri }) => uri));
    for (;;) {
        let next = end;
        while (state.src.charCodeAt(next) === 0x20) {
            next++;
        }
        const marker = citedAt(state.src, next, documents);
        if (!marker) {
            break;
        }
        marker.cited.forEach(({ uri }) => cited.add(uri));
        end = next + marker.length;
    }

    if (!silent) {
        const [document] = first.cited;
        const token = state.push('ai_citation', '', 0);
        token.meta = {
            title: document.title ?? document.uri,
            more: cited.size - 1,
        };
    }
    state.pos = end;
    return true;
};

const markdown = new MarkdownIt({ html: false, linkify: true });
// an image would make the browser call any host named in the answer
markdown.disable('image');
markdown.inline.ruler.before('link', 'ai_citation', citationRule);
// before the escapes: \( and \[ open a formula, they are not escaped brackets
markdown.inline.ruler.before('escape', 'ai_math', mathRule);
markdown.renderer.rules.math = renderMath;
markdown.renderer.rules.ai_citation = (tokens: Token[], idx: number) => {
    const { title, more } = tokens[idx].meta;
    // by code point: never cut an emoji in two
    const characters = Array.from(title as string);
    const shown =
        characters.length > TITLE_MAX_LENGTH
            ? `${characters.slice(0, TITLE_MAX_LENGTH).join('')}…`
            : title;
    const chip = `<span class="ai-search-citation" title="${markdown.utils.escapeHtml(title)}">${markdown.utils.escapeHtml(shown)}</span>`;
    return more > 0
        ? `${chip}<span class="ai-search-citation-more">+${more}</span>`
        : chip;
};

// links of an LLM answer never replace the page
const defaultLinkOpen =
    markdown.renderer.rules.link_open ??
    ((tokens: any[], idx: number, options: unknown, _env: unknown, self: any) =>
        self.renderToken(tokens, idx, options));
markdown.renderer.rules.link_open = (
    tokens: Token[],
    idx: number,
    ...rest: [unknown, unknown, unknown]
) => {
    tokens[idx].attrSet('target', '_blank');
    tokens[idx].attrSet('rel', 'noopener noreferrer');
    return defaultLinkOpen(tokens, idx, ...rest);
};

export const renderAnswer = (
    content: string,
    documents: AiSearchDocument[],
): string => markdown.render(content, { documents });
