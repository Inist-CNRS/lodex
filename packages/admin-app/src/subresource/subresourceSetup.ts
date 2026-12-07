import { SCOPE_DOCUMENT } from '@lodex/common';

import type { SubResource } from './index';

// A JSON value, or a string holding one
const parse = (value: unknown): unknown => {
    if (typeof value !== 'string') {
        return value;
    }
    try {
        return JSON.parse(value);
    } catch (error) {
        return undefined;
    }
};

// The keys of an object, or of the first object of a list
export const getKeys = (value: unknown): string[] => {
    const parsed = parse(value);
    if (!parsed || typeof parsed !== 'object') {
        return [];
    }
    if (Array.isArray(parsed)) {
        return parsed[0] && typeof parsed[0] === 'object'
            ? Object.keys(parsed[0])
            : [];
    }
    return Object.keys(parsed);
};

export type CandidateColumn = {
    column: string;
    count: number;
    keys: string[];
    // the name of the subresource already made from this column
    usedBy: string | null;
};

// The columns a subresource can be made from: every column, those holding
// objects on a line of the excerpt first, the first such line giving the
// count and the keys. The others may hold objects further down
export const getCandidateColumns = (
    columns: string[],
    lines: Record<string, unknown>[],
    subresources: SubResource[],
    currentId?: string,
): CandidateColumn[] => {
    const candidates = columns.map((column) => {
        const value = lines
            .map((line) => line[column])
            .find((value) => getKeys(value).length);
        const parsed = value === undefined ? undefined : parse(value);
        const usedBy = subresources.find(
            ({ _id, path }) => path === column && _id !== currentId,
        );
        return {
            column,
            count:
                value === undefined
                    ? 0
                    : Array.isArray(parsed)
                      ? parsed.length
                      : 1,
            keys: value === undefined ? [] : getKeys(value),
            usedBy: usedBy?.name ?? null,
        };
    });
    return [
        ...candidates.filter(({ keys }) => keys.length),
        ...candidates.filter(({ keys }) => !keys.length),
    ];
};

export const suggestIdentifier = (keys: string[]) =>
    keys.find((key) => /^(id|_id|identifier|uri|key)$/i.test(key)) ?? null;

export const suggestTitle = (keys: string[]) =>
    keys.find((key) => /name|title|label|nom|titre/i.test(key)) ?? null;

// The field "From a column" makes on a subresource page
// (getTransformers in frontend-common/fields/reducer.ts)
export const getSubresourceFieldBody = (
    key: string,
    subresource: { _id: string; path: string },
    position: number,
) => ({
    label: key,
    display: true,
    searchable: false,
    classes: [],
    overview: 0,
    position,
    scope: SCOPE_DOCUMENT,
    subresourceId: subresource._id,
    transformers: [
        {
            operation: 'COLUMN',
            args: [{ name: 'column', type: 'column', value: subresource.path }],
        },
        { operation: 'PARSE' },
        {
            operation: 'GET',
            args: [{ name: 'path', type: 'string', value: key }],
        },
    ],
});
