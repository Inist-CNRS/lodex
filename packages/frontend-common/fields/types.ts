export type Field<T extends object = { [key: string]: unknown }> = {
    _id: string;
    name: string;
    language?: string;
    completes?: boolean;
    width?: number;
    label?: string;
    scheme?: string;
    subresourceId?: string;
    // the page that owns the field, when its scope is 'page'
    pageId?: string;
    overview?: number;
    // the most lines the search result shows for its slot, 0: no limit
    overviewLines?: number;
    position?: number;
    isDefaultSortField?: boolean;
    sortOrder?: 'asc' | 'desc';
    scope?: string;
    format?: {
        name: string;
        args?: T;
    };
    composedOf?: {
        fields: string[];
    };
};

export interface TransformerDraft {
    operation: string;
    args?: {
        name: string;
        type: string;
        value: string;
    }[];
}
export interface Transformer extends TransformerDraft {
    id: string;
}

export interface PreviewLine {
    [fieldName: string]: string;
}
