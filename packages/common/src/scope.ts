export type ScopeType =
    | typeof SCOPE_DATASET
    | typeof SCOPE_GRAPHIC
    | typeof SCOPE_COLLECTION
    | typeof SCOPE_DOCUMENT
    | typeof SCOPE_PAGE;

export const SCOPE_DATASET = 'dataset';
export const SCOPE_GRAPHIC = 'graphic';
export const SCOPE_COLLECTION = 'collection';
export const SCOPE_DOCUMENT = 'document';
export const SCOPE_PAGE = 'page';

/** Shown on the site outside of the resources: home, graphs, pages */
export const isSiteScope = (scope?: string) =>
    scope === SCOPE_DATASET || scope === SCOPE_GRAPHIC || scope === SCOPE_PAGE;

/** Path, in the admin, of the list of fields a field belongs to */
export const getDisplayPath = (
    scope: string,
    { subresourceId, pageId }: { subresourceId?: string; pageId?: string } = {},
) => {
    if (scope === SCOPE_PAGE) {
        return pageId ? `/display/pages/${pageId}` : '/display/pages';
    }
    if (scope === SCOPE_DOCUMENT) {
        return subresourceId
            ? `/display/${SCOPE_DOCUMENT}/subresource/${subresourceId}`
            : `/display/${SCOPE_DOCUMENT}/main`;
    }
    return `/display/${scope}`;
};

const getFieldsOfPage = (fields: any, pageId?: string) =>
    fields.filter(
        (field: any) => field.scope === SCOPE_PAGE && field.pageId === pageId,
    );

export const hasSimilarScope = (scope: any) => (field: any) => {
    if (scope === field.scope) {
        return true;
    }
    const similarScopes = [SCOPE_DOCUMENT, SCOPE_COLLECTION];
    return similarScopes.includes(scope) && similarScopes.includes(field.scope);
};

/**
 * @param fields
 * @param scope
 * @param subresourceId
 * @param pageId
 * @return {Array<{
 *  _id: string;
 *  classes: Array<any>;
 *  count: number;
 *  display: boolean;
 *  format: any;
 *  internalName: string;
 *  label: string;
 *  name: string;
 *  overview: number;
 *  position: number;
 *  scope: string;
 *  searchable: boolean;
 *  transformers: Array<any>
 * }>}
 */
export const getFieldForSpecificScope = (
    fields: any,
    scope: any,
    subresourceId?: string,
    pageId?: string,
) => {
    if (scope === SCOPE_PAGE) {
        return getFieldsOfPage(fields, pageId);
    }

    if (scope === SCOPE_DATASET || scope === SCOPE_GRAPHIC) {
        return fields.filter(
            (field: any) =>
                field.scope === SCOPE_GRAPHIC || field.scope === SCOPE_DATASET,
        );
    }

    if (scope === SCOPE_COLLECTION || scope === SCOPE_DOCUMENT) {
        if (subresourceId === undefined) {
            return fields.filter(
                (field: any) =>
                    (field.scope === SCOPE_COLLECTION ||
                        field.scope === SCOPE_DOCUMENT) &&
                    field.subresourceId === undefined,
            );
        }

        return fields.filter(
            (field: any) =>
                (field.scope === SCOPE_COLLECTION ||
                    field.scope === SCOPE_DOCUMENT) &&
                field.subresourceId === subresourceId,
        );
    }

    return fields;
};

export const getFieldToCaptionForSpecificScope = (
    fields: any,
    scope: any,
    subresourceId?: string,
    pageId?: string,
) => {
    if (scope === SCOPE_PAGE) {
        return getFieldsOfPage(fields, pageId);
    }

    if (scope === SCOPE_DATASET) {
        return fields.filter((field: any) => field.scope === SCOPE_DATASET);
    }
    if (scope === SCOPE_GRAPHIC) {
        return fields.filter((field: any) => field.scope === SCOPE_GRAPHIC);
    }

    if (scope === SCOPE_COLLECTION || scope === SCOPE_DOCUMENT) {
        if (subresourceId === undefined) {
            return fields.filter(
                (field: any) =>
                    (field.scope === SCOPE_COLLECTION ||
                        field.scope === SCOPE_DOCUMENT) &&
                    field.subresourceId === undefined,
            );
        }

        return fields.filter(
            (field: any) =>
                (field.scope === SCOPE_COLLECTION ||
                    field.scope === SCOPE_DOCUMENT) &&
                field.subresourceId === subresourceId,
        );
    }

    return fields;
};

export const SCOPES = [
    SCOPE_DATASET,
    SCOPE_GRAPHIC,
    SCOPE_COLLECTION,
    SCOPE_DOCUMENT,
    SCOPE_PAGE,
];
