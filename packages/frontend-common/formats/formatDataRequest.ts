import getQueryString from '../utils/getQueryString';
import { isPrecomputed } from './checkPredicate';

// @ts-expect-error TS7006
export const splitPrecomputedNameAndRoutine = (value) => {
    if (!value || typeof value !== 'string') {
        return {
            precomputedName: null,
            routine: null,
        };
    }

    let url = null;
    try {
        url = new URL(value);

        return {
            precomputedName: url.searchParams.get('precomputedName'),
            precomputedValueColumn: url.searchParams.get(
                'precomputedValueColumn',
            ),
            precomputedLabelColumn: url.searchParams.get(
                'precomputedLabelColumn',
            ),
            routine: `${url.protocol}//${url.host}${url.pathname}`,
        };
    } catch (_e) {
        url = new URL(`http://${value}`);
    }

    return {
        precomputedName: url.searchParams.get('precomputedName'),
        precomputedValueColumn: url.searchParams.get('precomputedValueColumn'),
        precomputedLabelColumn: url.searchParams.get('precomputedLabelColumn'),
        routine: `/${url.host}${url.pathname}`,
    };
};

type GetFormatDataUrlOptions = {
    field: unknown;
    value: unknown;
    params?: Record<string, unknown>;
    filter?: Record<string, unknown> | null;
    uri?: string;
    withUri?: boolean;
};

export const getFormatDataUrl = ({
    field,
    value: rawValue,
    params,
    filter,
    uri,
    withUri,
}: GetFormatDataUrlOptions): { url: string; queryString: string } | null => {
    let value = rawValue;
    let precomputed = {};
    if (isPrecomputed(field)) {
        const precomputedFieldValue = splitPrecomputedNameAndRoutine(rawValue);
        precomputed = {
            precomputedName: precomputedFieldValue.precomputedName,
            ...(precomputedFieldValue.precomputedValueColumn
                ? {
                      precomputedValueColumn:
                          precomputedFieldValue.precomputedValueColumn,
                  }
                : {}),
            ...(precomputedFieldValue.precomputedLabelColumn
                ? {
                      precomputedLabelColumn:
                          precomputedFieldValue.precomputedLabelColumn,
                  }
                : {}),
        };
        value = precomputedFieldValue.routine;
    }

    if (typeof value !== 'string') {
        return null;
    }

    const queryString = getQueryString({
        params: {
            ...precomputed,
            ...params,
            ...(filter || {}),
            ...(withUri && { uri }),
        },
    });

    return { url: value, queryString };
};

type AppliedFacets = Record<string, { value: unknown }[]>;

type GetFacetedFormatDataUrlOptions = {
    field: unknown;
    value: unknown;
    params?: Record<string, unknown>;
    filter?: Record<string, unknown> | null;
    appliedFacets?: AppliedFacets | null;
    invertedFacets?: string[] | null;
    match?: string | null;
};

// The request of a dataset or graphic field on a page with facets and a
// search (graph page): the routine of the characteristic, filtered by the
// applied facets (their values), the inverted facets and the search.
export const getFacetedFormatDataUrl = ({
    field,
    value,
    params,
    filter,
    appliedFacets,
    invertedFacets,
    match,
}: GetFacetedFormatDataUrlOptions): { url: string; queryString: string } => {
    const { precomputedName, routine } = splitPrecomputedNameAndRoutine(value);
    const precomputed = isPrecomputed(field) ? { precomputedName } : {};
    const facets = Object.fromEntries(
        Object.entries(appliedFacets || {}).map(([facetName, values]) => [
            facetName,
            values.map((facetValue) => facetValue.value),
        ]),
    );

    // getQueryString types the facets and the inverted facets as strings: qs
    // writes the arrays as the routines expect them
    const queryString = getQueryString({
        facets,
        invertedFacets,
        match,
        params: {
            ...precomputed,
            ...params,
            ...(filter || {}),
        },
    } as unknown as Parameters<typeof getQueryString>[0]);

    return { url: routine as string, queryString };
};

const RUN_PATH = /^(\/instance\/[^/]+)?\/api\/run\//;

export const isLocalRoutineSource = (
    value: unknown,
    origin: string,
): boolean => {
    if (!value || typeof value !== 'string') {
        return false;
    }
    if (value.startsWith('/')) {
        return RUN_PATH.test(value);
    }
    try {
        const url = new URL(value);
        return url.origin === origin && RUN_PATH.test(url.pathname);
    } catch (_e) {
        // no scheme: a relative path written without its leading slash
        return RUN_PATH.test(`/${value}`);
    }
};
