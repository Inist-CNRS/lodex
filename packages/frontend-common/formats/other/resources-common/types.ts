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

export type ResourcesListArgs = {
    params?: {
        maxSize?: number;
        maxValue?: number;
        minValue?: number;
        orderBy?: string;
        maxResources?: number;
        minSimilarity?: number;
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
    pageSize?: number;
    openInNewTab?: boolean;
    // Absent: format saved before this setting (title and description only).
    // true: the search syndication's information. false: displayedFields.
    useSearchSyndication?: boolean;
    // Names of the fields chosen in the format, kept when the toggle is on.
    displayedFields?: Partial<Record<DisplayedFieldKey, string>>;
};
