import { SCOPE_COLLECTION, SCOPE_DOCUMENT } from '@lodex/common';

export type AiSearchTextField = { name: string; label: string };

type AiSearchFieldLike = {
    name: string;
    label?: string;
    internalName?: string;
    display?: boolean;
    scope?: string;
    completes?: string;
    composedOf?: { isComposedOf?: boolean; fields?: string[] };
    transformers?: { operation?: string }[];
};

// the first operations of a field fed by dataset columns, the « fromColumns »
// and subresource sources of the admin (GET_SOURCE_VALUE_FROM_TRANSFORMERS).
// An allowlist: a fixed text (an HTML banner…), a routine, a precomputed or a
// source added later is never sent to the LLM of the public site.
const FROM_DATASET = new Set(['COLUMN', 'CONCAT']);

const heading = ({ label, internalName, name }: AiSearchFieldLike) =>
    label?.trim() || internalName?.trim() || name;

const compositeChildren = ({ composedOf }: AiSearchFieldLike) =>
    composedOf?.isComposedOf ? composedOf.fields ?? [] : [];

/**
 * The fields whose values make the text of each document sent to the rerank
 * and rag services: only what the visitor sees on the resource page, and only
 * data from the dataset. Each comes with the heading of its section.
 *
 * Follows the resource page (getRootCollectionFields, then CompositeProperty
 * and PropertyLinkedFields under each field): the top-level fields are the
 * displayed ones, and under each of them come its composite children, then
 * the fields that complete it, whatever their own `display`.
 */
export const toAiSearchTextFields = (
    fields: AiSearchFieldLike[],
): AiSearchTextField[] => {
    const byName = new Map(fields.map((field) => [field.name, field]));
    const children = new Set(fields.flatMap(compositeChildren));
    const isTopLevel = (field: AiSearchFieldLike) =>
        field.display === true &&
        (field.scope === SCOPE_DOCUMENT || field.scope === SCOPE_COLLECTION) &&
        !field.completes &&
        !children.has(field.name);

    // a field is visited once: no cycle, no section sent twice
    const visited = new Set<string>();
    const shown: AiSearchFieldLike[] = [];
    const visit = (field: AiSearchFieldLike | undefined) => {
        if (!field || visited.has(field.name)) {
            return;
        }
        visited.add(field.name);
        shown.push(field);
        compositeChildren(field).forEach((name) => visit(byName.get(name)));
        fields
            .filter(({ completes }) => completes === field.name)
            .forEach(visit);
    };
    fields.filter(isTopLevel).forEach(visit);

    return shown
        .filter(({ transformers }) =>
            FROM_DATASET.has(transformers?.[0]?.operation ?? ''),
        )
        .map((field) => ({ name: field.name, label: heading(field) }));
};
