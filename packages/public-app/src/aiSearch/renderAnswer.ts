// @ts-expect-error TS7016
import MarkdownIt from 'markdown-it';
import { getResourceUri, type AiSearchDocument } from '@lodex/common';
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

export type RenderAnswerOptions = {
    // prefixes a resource path with the base of the site (/instance/<tenant>)
    toHref?: (pathname: string) => string;
    // the accessible name of "+N", from the number of sources of its chip
    moreLabel?: (count: number) => string;
};

export type RenderedAnswer = {
    html: string;
    // the documents of each chip, in the order of the chips: the chip
    // `data-citation="i"` links to the first document of `citations[i]`
    citations: AiSearchDocument[][];
};

type Env = RenderAnswerOptions & {
    documents: AiSearchDocument[];
    citations: AiSearchDocument[][];
};
type Meta = { index: number };
type Token = { meta: Meta; attrSet: (name: string, value: string) => void };
type StateInline = {
    src: string;
    pos: number;
    env: Env;
    push: (type: string, tag: string, nesting: number) => Token;
};

const citationRule = (state: StateInline, silent: boolean) => {
    if (state.src.charCodeAt(state.pos) !== 0x5b /* [ */) {
        return false;
    }
    const { documents } = state.env;
    const first = citedAt(state.src, state.pos, documents);
    if (!first) {
        return false;
    }

    // consecutive markers (only spaces between) are grouped
    let end = state.pos + first.length;
    const cited = new Map(
        first.cited.map((document) => [document.uri, document]),
    );
    for (;;) {
        let next = end;
        while (state.src.charCodeAt(next) === 0x20) {
            next++;
        }
        const marker = citedAt(state.src, next, documents);
        if (!marker) {
            break;
        }
        marker.cited.forEach(
            (document) =>
                cited.has(document.uri) || cited.set(document.uri, document),
        );
        end = next + marker.length;
    }

    if (!silent) {
        const { citations } = state.env;
        const token = state.push('ai_citation', '', 0);
        token.meta = { index: citations.length };
        citations.push([...cited.values()]);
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
const defaultMoreLabel = (count: number) => `Show the ${count} cited sources`;
const escape = (text: string): string => markdown.utils.escapeHtml(text);

markdown.renderer.rules.ai_citation = (
    tokens: Token[],
    idx: number,
    _options: unknown,
    env: Env,
) => {
    const { index } = tokens[idx].meta;
    const [document, ...others] = env.citations[index];
    const title = document.title ?? document.uri;
    // by code point: never cut an emoji in two
    const characters = Array.from(title);
    const shown =
        characters.length > TITLE_MAX_LENGTH
            ? `${characters.slice(0, TITLE_MAX_LENGTH).join('')}…`
            : title;
    const toHref = env.toHref ?? ((pathname: string) => pathname);
    const href = toHref(getResourceUri({ uri: document.uri }) as string);
    // a shortened chip is still named after the whole title
    const name = shown === title ? '' : ` aria-label="${escape(title)}"`;
    // every resource of the group, to find the chips citing a resource
    // (uris never contain spaces: see URI)
    const cites = escape(env.citations[index].map(({ uri }) => uri).join(' '));
    const chip = `<a class="ai-search-citation" href="${escape(href)}" target="_blank" rel="noopener noreferrer"${name} data-citation="${index}" data-cites="${cites}">${escape(shown)}</a>`;
    if (!others.length) {
        return chip;
    }
    const label = escape(
        (env.moreLabel ?? defaultMoreLabel)(others.length + 1),
    );
    // aria-expanded is kept up to date by AiSearchAnswer
    return `${chip}<span class="ai-search-citation-more" data-citation="${index}" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}">+${others.length}</span>`;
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
    options: RenderAnswerOptions = {},
): RenderedAnswer => {
    const env: Env = { ...options, documents, citations: [] };
    const html = markdown.render(content, env);
    return { html, citations: env.citations };
};

// a token of the parsed answer, as answerToText reads it
export type AnswerToken = {
    type: string;
    content: string;
    info: string;
    markup: string;
    meta: Meta | null;
    children: AnswerToken[] | null;
    attrGet: (name: string) => string | null;
};

// the tokens of an answer and the documents of each chip, as renderAnswer
// finds them, without rendering the HTML (nor the formulas)
export const parseAnswer = (
    content: string,
    documents: AiSearchDocument[],
): { tokens: AnswerToken[]; citations: AiSearchDocument[][] } => {
    const env: Env = { documents, citations: [] };
    const tokens: AnswerToken[] = markdown.parse(content, env);
    return { tokens, citations: env.citations };
};

export const citationsOf = (
    content: string,
    documents: AiSearchDocument[],
): AiSearchDocument[][] => parseAnswer(content, documents).citations;
