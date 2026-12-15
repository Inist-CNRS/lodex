export type AiSearchTextField = { name: string; label: string };

type AiSearchFieldLike = {
    name: string;
    label?: string;
    internalName?: string;
    display?: boolean;
    transformers?: { operation?: string }[];
};

// the first operations of a field fed by dataset columns, the « fromColumns »
// and subresource sources of the admin (GET_SOURCE_VALUE_FROM_TRANSFORMERS).
// An allowlist: a fixed text (an HTML banner…), a routine, a precomputed or a
// source added later is never sent to the LLM of the public site.
const FROM_DATASET = new Set(['COLUMN', 'CONCAT']);

const heading = ({ label, internalName, name }: AiSearchFieldLike) =>
    label?.trim() || internalName?.trim() || name;

/**
 * The fields whose values make the text of each document sent to the rerank
 * and rag services: only what the visitor sees on the resource page, and only
 * data from the dataset. Each comes with the heading of its section.
 */
export const toAiSearchTextFields = (
    fields: AiSearchFieldLike[],
): AiSearchTextField[] =>
    fields
        .filter(
            ({ display, transformers }) =>
                display === true &&
                FROM_DATASET.has(transformers?.[0]?.operation ?? ''),
        )
        .map((field) => ({ name: field.name, label: heading(field) }));
