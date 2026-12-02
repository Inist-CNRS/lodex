import { useEffect, useRef, useState } from 'react';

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
    // The routine is reloading: data is empty until it answers.
    isLoading?: boolean;
}

export const useResourcesPagination = <T>({
    data: receivedData,
    total: receivedTotal,
    pageSize: pageSizeArg,
    allowToLoadMore,
    maxResources,
    filterFormatData,
    isLoading = false,
}: UseResourcesPaginationArgs<T>) => {
    // An invalid saved pageSize (null after the input was emptied) would show no item at all.
    const pageSize = toPageSize(pageSizeArg);
    // Counts whole pages; what is shown stops at the limit.
    const [more, setMore] = useState(pageSize);
    const [page, setPage] = useState(0);

    // Keep the resources already shown while the next ones load, so the list
    // (and the scroll position of an infinite scroll) does not collapse.
    const last = useRef({ data: receivedData, total: receivedTotal });
    if (!isLoading) {
        last.current = { data: receivedData, total: receivedTotal };
    }
    const { data, total } = isLoading
        ? last.current
        : { data: receivedData, total: receivedTotal };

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

    // Data this hook did not ask for (a facet reloads the first page, another
    // resource has other similar ones) starts the list over: the page and the
    // loaded count would point past the new data.
    const requested = useRef(false);
    useEffect(() => {
        if (isLoading) {
            return;
        }
        if (requested.current) {
            requested.current = false;
            return;
        }
        setMore(pageSize);
        setPage(0);
    }, [receivedData, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

    const loadUpTo = (count: number) => {
        setMore(count);
        const maxSize = Math.min(count, listed);
        // after "Fewer", the next pages are already loaded
        if (!isSimilarityMode && maxSize > data.length) {
            requested.current = true;
            filterFormatData({ maxSize });
        }
    };

    const handleMore = () => {
        if (!isLoading) {
            loadUpTo(more + pageSize);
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

    const pageCount = isPaginated ? Math.ceil(listed / pageSize) : 1;
    // ponytail: the routines take no offset, so page n loads the n first pages
    // (maxSize) and shows the last one. Add a skip to the routines if pages get far.
    const goToPage = (newPage: number) => {
        setPage(newPage);
        const needed = (newPage + 1) * pageSize;
        if (needed > more) {
            loadUpTo(needed);
        }
    };
    // Until the requested page arrives, the previous one stays on screen.
    const shownPage = useRef(0);
    if (data.length > page * pageSize) {
        shownPage.current = page;
    }
    const pageStart = shownPage.current * pageSize;
    const pageItems = isPaginated
        ? data.slice(pageStart, Math.min(pageStart + pageSize, listed))
        : data;

    return {
        // what is on screen: the previous data while the routine reloads
        data,
        total,
        isSimilarityMode,
        isPaginated,
        items,
        isLoading,
        pageSize,
        firstItems: isPaginated
            ? data.slice(0, Math.min(pageSize, listed))
            : data,
        page,
        pageCount,
        pageItems,
        // index of the first resource of the page on screen
        pageStart,
        goToPage,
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
