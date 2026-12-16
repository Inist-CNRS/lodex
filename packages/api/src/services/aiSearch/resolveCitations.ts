import {
    AI_SEARCH_CITATION_SOURCE,
    splitCitationUris,
    type AiSearchDocument,
} from '@lodex/common';

// the published resources of these uris, as documents (the uris not found
// are left out)
export type FindPublishedDocuments = (
    uris: string[],
) => Promise<AiSearchDocument[]>;

type ResolveCitationsInput = {
    answer: string;
    // the documents the routine sent to the model for this question
    documents: AiSearchDocument[];
    // the documents of the earlier answers of the discussion
    previousDocuments: AiSearchDocument[];
    findPublished: FindPublishedDocuments;
};

// a marker, with the spaces before it (group 1) and the emphasis around it
// (group 2): removed with it when it cites nothing. Its list of uris is group
// 3. A marker followed by `(`, or by a `[` that starts no other marker, is
// the text of a markdown link (`[https://…](https://…)`, `[https://…][1]`),
// not a citation; markers written back to back (`[uid:/a][uid:/b]`) are.
// (matchAll and replace both start a global regex from 0: they can be shared)
const CITATIONS = new RegExp(
    `([ \\t]*)(\\*\\*|\\*|__|_)?${AI_SEARCH_CITATION_SOURCE}\\2(?!\\()(?!(?!${AI_SEARCH_CITATION_SOURCE})\\[)`,
    'g',
);

// any text up to a blank line: a code span or a formula ends with its
// paragraph, as in markdown-it (only a fenced block spans blank lines)
const IN_PARAGRAPH = String.raw`(?:(?!\n[ \t]*\n)[\s\S])*?`;

// where the public app never looks for citations: code blocks and spans, and
// the formulas of mathRule ($$…$$, \[…\], \(…\), $…$). A lone $ follows its
// isInlineDollar: it hugs its content and no digit follows the closing $
// ("between $5 and $10" is no formula)
const SKIPPED = new RegExp(
    [
        String.raw`${'```'}[\s\S]*?${'```'}`,
        String.raw`~~~[\s\S]*?~~~`,
        String.raw`(${'`'}+)${IN_PARAGRAPH}\1`,
        String.raw`\$\$${IN_PARAGRAPH}\$\$`,
        String.raw`\\\[${IN_PARAGRAPH}\\\]`,
        String.raw`\\\(${IN_PARAGRAPH}\\\)`,
        String.raw`\$(?=\S)[^$\n]*?(?<=\S)\$(?!\d)`,
    ].join('|'),
    'g',
);

// the uri's scheme, with its colon: `uid:` for `uid:/x`
const schemeOf = (uri: string) => uri.slice(0, uri.indexOf(':') + 1);

/**
 * The model may cite a resource missing from the answer's documents: one of
 * an earlier answer, or a uri it garbled. Each is looked up in the earlier
 * answers, then in the published dataset, and added to the documents, so
 * the answer shows it as a chip. A uri found nowhere is removed from the
 * answer: a raw marker means nothing to the visitor.
 * Like the public app, brackets in code and formulas are not citations; nor
 * are the uris whose scheme is not one of the discussion's documents.
 * Rejects when the lookup in the dataset fails.
 */
export const resolveCitations = async ({
    answer,
    documents,
    previousDocuments,
    findPublished,
}: ResolveCitationsInput): Promise<{
    answer: string;
    documents: AiSearchDocument[];
}> => {
    const known = new Set(documents.map(({ uri }) => uri));
    // only a uri of the dataset's form is a citation: `[fr:Paris]` is text
    const schemes = new Set(
        [...documents, ...previousDocuments].map(({ uri }) => schemeOf(uri)),
    );
    const isCitation = (uri: string) => schemes.has(schemeOf(uri));
    const skipped = [...answer.matchAll(SKIPPED)].map(({ index, 0: text }) => [
        index,
        index + text.length,
    ]);
    const isSkipped = (position: number) =>
        skipped.some(([start, end]) => position >= start && position < end);
    // the position of a match's `[`, after its spaces and emphasis
    const bracketOf = (index: number, marker: string) =>
        index + marker.indexOf('[');

    // unique, in the order of their first citation
    const missing = [
        ...new Set(
            [...answer.matchAll(CITATIONS)]
                .filter(
                    ({ index, 0: marker }) =>
                        !isSkipped(bracketOf(index, marker)),
                )
                .flatMap((match) => splitCitationUris(match[3])),
        ),
    ].filter((uri) => !known.has(uri) && isCitation(uri));
    if (!missing.length) {
        return { answer, documents };
    }

    // an earlier answer's document first: the dataset is only queried for
    // the others
    const byUri = (list: AiSearchDocument[]) =>
        new Map(list.map((document) => [document.uri, document]));
    const previous = byUri(previousDocuments);
    const notInHistory = missing.filter((uri) => !previous.has(uri));
    const published = byUri(
        notInHistory.length ? await findPublished(notInHistory) : [],
    );

    const added = missing.flatMap(
        (uri) => previous.get(uri) ?? published.get(uri) ?? [],
    );
    added.forEach(({ uri }) => known.add(uri));

    const cleaned = answer.replace(CITATIONS, (...match) => {
        const [marker, spaces, emphasis = '', list] = match;
        // the offset comes after every group, those of the lookahead included
        const index = match[match.length - 2];
        if (isSkipped(bracketOf(index, marker))) {
            return marker;
        }
        const uris = splitCitationUris(list);
        const kept = uris.filter((uri) => known.has(uri) || !isCitation(uri));
        if (kept.length === uris.length) {
            return marker;
        }
        if (!kept.length) {
            return '';
        }
        return `${spaces}${emphasis}[${kept.join(', ')}]${emphasis}`;
    });

    return { answer: cleaned, documents: [...documents, ...added] };
};
