import { getResourceUri, type AiSearchDocument } from '@lodex/common';
import { parseAnswer, type AnswerToken } from './renderAnswer';

// the number of each cited resource, in order of first citation; shared by
// the answers of an exported discussion
export type SourceNumbering = {
    numbers: Map<string, number>;
    cited: AiSearchDocument[];
};

export const createSourceNumbering = (): SourceNumbering => ({
    numbers: new Map(),
    cited: [],
});

// the list of the cited resources, under its label: number, title and url
export const formatSources = (
    cited: AiSearchDocument[],
    sourcesLabel: string,
    toHref: (pathname: string) => string,
): string =>
    [
        sourcesLabel,
        ...cited.map(
            ({ uri, title }, index) =>
                `[${index + 1}] ${title ? `${title} — ` : ''}${toHref(getResourceUri({ uri }) as string)}`,
        ),
    ].join('\n');

const indent = (depth: number) => '  '.repeat(depth);

// The text of an answer: no markdown marks, formulas as their LaTeX source,
// each cited resource numbered by `numbering` ([1], [1, 2]), which is
// filled in place. The citations are found by the parser that renders the
// chips.
export const answerBodyToText = (
    content: string,
    documents: AiSearchDocument[],
    numbering: SourceNumbering,
): string => {
    const { tokens, citations } = parseAnswer(content, documents);

    const { numbers, cited } = numbering;
    const numberOf = (document: AiSearchDocument) => {
        if (!numbers.has(document.uri)) {
            cited.push(document);
            numbers.set(document.uri, cited.length);
        }
        return numbers.get(document.uri);
    };
    // a chip never cites a resource twice (citationRule): no repeated number
    const citationLabel = (index: number) =>
        `[${citations[index].map(numberOf).join(', ')}]`;

    const inlineText = (children: AnswerToken[]) => {
        let text = '';
        // the open links: their url, where their text starts, and whether
        // the text is the address itself (www.ex.org, a@b.fr, <https://…>)
        const links: { href: string; start: number; bare: boolean }[] = [];
        children.forEach((child) => {
            switch (child.type) {
                case 'text':
                case 'code_inline':
                    text += child.content;
                    break;
                case 'softbreak':
                case 'hardbreak':
                    text += '\n';
                    break;
                case 'link_open':
                    links.push({
                        href: child.attrGet('href') ?? '',
                        start: text.length,
                        bare:
                            child.markup === 'linkify' ||
                            child.markup === 'autolink',
                    });
                    break;
                case 'link_close': {
                    const link = links.pop();
                    if (
                        link &&
                        !link.bare &&
                        text.slice(link.start) !== link.href
                    ) {
                        text += ` (${link.href})`;
                    }
                    break;
                }
                case 'ai_citation':
                    text += citationLabel(child.meta!.index);
                    break;
                case 'math':
                    text +=
                        child.info === 'display'
                            ? `$$${child.content}$$`
                            : `$${child.content}$`;
                    break;
            }
        });
        return text;
    };

    let text = '';
    // the open lists; the top-level list or table the last block belongs to,
    // whose blocks follow each other line by line
    const lists: { ordered: boolean; next: number }[] = [];
    let group = 0;
    let lastGroup: number | null = null;
    // the cells of the table row being read
    let cells: string[] | null = null;
    // the marker of a list item, written before its first block
    let marker: string | null = null;

    const addBlock = (block: string, inTable = false) => {
        const depth = lists.length;
        const current = depth || inTable ? group : null;
        if (text) {
            text += current !== null && current === lastGroup ? '\n' : '\n\n';
        }
        const prefix = marker ?? indent(depth);
        marker = null;
        text += prefix + block.split('\n').join(`\n${indent(depth)}`);
        lastGroup = current;
    };

    tokens.forEach((token) => {
        switch (token.type) {
            case 'table_open':
                group++;
                break;
            case 'tr_open':
                cells = [];
                break;
            case 'tr_close':
                addBlock(cells!.join(' | '), true);
                cells = null;
                break;
            case 'bullet_list_open':
            case 'ordered_list_open':
                if (!lists.length) {
                    group++;
                }
                lists.push({
                    ordered: token.type === 'ordered_list_open',
                    next: Number(token.attrGet('start') ?? 1),
                });
                break;
            case 'bullet_list_close':
            case 'ordered_list_close':
                lists.pop();
                break;
            case 'list_item_open': {
                const list = lists[lists.length - 1];
                const bullet = list.ordered ? `${list.next++}. ` : '- ';
                // an item opening with a nested list keeps its own marker
                marker =
                    marker === null
                        ? indent(lists.length - 1) + bullet
                        : marker + bullet;
                break;
            }
            case 'list_item_close':
                // an empty item writes nothing, its marker included
                marker = null;
                break;
            case 'inline':
                if (cells) {
                    cells.push(inlineText(token.children ?? []));
                } else {
                    addBlock(inlineText(token.children ?? []));
                }
                break;
            case 'fence':
            case 'code_block':
                addBlock(token.content.replace(/\n$/, ''));
                break;
        }
    });

    return text.trimEnd();
};

// An answer as plain text, to paste anywhere, its cited resources listed at
// the end with their title and url
export const answerToText = (
    content: string,
    documents: AiSearchDocument[],
    {
        toHref,
        sourcesLabel,
    }: {
        // prefixes a resource path with the absolute base of the site
        toHref: (pathname: string) => string;
        // the line above the list of the sources
        sourcesLabel: string;
    },
): string => {
    const numbering = createSourceNumbering();
    const text = answerBodyToText(content, documents, numbering);
    return numbering.cited.length
        ? `${text}\n\n${formatSources(numbering.cited, sourcesLabel, toHref)}`.trimEnd()
        : text;
};
