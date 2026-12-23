import type { Lines } from '../../utils/lines';

export type DisplayedFieldKey =
    | 'title'
    | 'subtitle'
    | 'summary'
    | 'detail1'
    | 'detail2';

// A resource as the routines return it (syndication, similarity…).
export type Resource = Partial<Record<DisplayedFieldKey, string>> & {
    id?: string;
    url?: string;
    similarity?: number;
};

// The field of a resources format and the resource it is displayed on (none
// for a dataset or graphic field).
export type ResourcesField = {
    name?: string;
    label?: string;
    scope?: string;
    transformers?: { operation: string }[];
    [key: string]: unknown;
};
export type SourceResource = { uri?: string; [key: string]: unknown } | null;

export const LOAD_MORE_MODES = [
    'button',
    'infiniteScroll',
    'pagination',
    'sidePanel',
] as const;

export type LoadMoreMode = (typeof LOAD_MORE_MODES)[number];

export type ResourcesListArgs = {
    params?: {
        maxSize?: number;
        maxValue?: number;
        minValue?: number;
        orderBy?: string;
        maxResources?: number;
        // null: cleared by the admin (see similarityInitialArgs)
        minSimilarity?: number | null;
        // Fields sent to the routine when useSearchSyndication is false
        // ('' displays nothing). See displayedInfo.ts.
        titleField?: string;
        subtitleField?: string;
        summaryField?: string;
        detail1Field?: string;
        detail2Field?: string;
    };
    showMinSimilarity?: boolean;
    allowToLoadMore?: boolean;
    // How the next resources show. Absent: 'button' (format saved before this setting).
    loadMoreMode?: LoadMoreMode;
    pageSize?: number;
    openInNewTab?: boolean;
    // Absent: format saved before this setting (title and description only).
    // true: the search syndication's information. false: displayedFields.
    useSearchSyndication?: boolean;
    // Names of the fields chosen in the format, kept when the toggle is on.
    displayedFields?: Partial<Record<DisplayedFieldKey, string>>;
    // The most lines of each information of a card. Absent: the defaults.
    lines?: Lines;
};
