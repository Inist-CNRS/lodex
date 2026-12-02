import { useState } from 'react';

import { toPageSize } from './pageSize';
import { getResourcesLimit } from './resourcesLimit';

export const hasSimilarity = (
    entry: unknown,
): entry is { similarity: number } =>
    typeof (entry as { similarity?: unknown } | null)?.similarity === 'number';

interface UseResourcesPaginationArgs<T> {
    data: T[];
    // undefined when the routine sends none
    total?: number;
    pageSize: unknown;
    allowToLoadMore: boolean;
    maxResources?: unknown;
    filterFormatData(args: { maxSize: number }): void;
}

export const useResourcesPagination = <T>({
    data,
    total,
    pageSize: pageSizeArg,
    allowToLoadMore,
    maxResources,
    filterFormatData,
}: UseResourcesPaginationArgs<T>) => {
    // An invalid saved pageSize (null after the input was emptied) would show no item at all.
    const pageSize = toPageSize(pageSizeArg);
    // Counts whole pages; what is shown stops at the limit.
    const [more, setMore] = useState(pageSize);

    const isSimilarityMode = data.some(hasSimilarity);
    const isPaginated = isSimilarityMode || allowToLoadMore;
    // Pagination is local in similarity mode.
    const listed = getResourcesLimit({
        total,
        received: data.length,
        maxResources,
        isSimilarityMode,
        allowToLoadMore,
    });

    const handleMore = () => {
        const newMore = more + pageSize;
        setMore(newMore);
        const maxSize = Math.min(newMore, listed);
        // after "Fewer", the next pages are already loaded
        if (!isSimilarityMode && maxSize > data.length) {
            filterFormatData({ maxSize });
        }
    };

    // The items are already loaded: hiding a page needs no request.
    const handleLess = () => {
        setMore(Math.max(pageSize, more - pageSize));
    };

    const items = isPaginated ? data.slice(0, Math.min(more, listed)) : data;
    const showMore = isSimilarityMode
        ? items.length < listed
        : allowToLoadMore && more < listed;
    const showLess = isPaginated && items.length > pageSize;

    return {
        isSimilarityMode,
        items,
        // the props of PaginationButtons
        pagination: {
            isSimilarityMode,
            shown: items.length,
            total: listed,
            showMore,
            showLess,
            onMore: handleMore,
            onLess: handleLess,
        },
    };
};
