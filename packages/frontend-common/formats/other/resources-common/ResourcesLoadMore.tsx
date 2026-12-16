import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
    Box,
    Button,
    CircularProgress,
    Pagination,
    Typography,
    type SxProps,
    type Theme,
} from '@mui/material';

import { SidePanel } from '../../../components/SidePanel';
import { useTranslate } from '../../../i18n/I18NContext';
import { PaginationButtons } from './SimilarityParts';
import { toLoadMoreMode } from './resourcesLimit';
import type { LoadMoreMode } from './types';
import type { useResourcesPagination } from './useResourcesPagination';

type ResourcesList<T> = ReturnType<typeof useResourcesPagination<T>>;

interface ResourcesLoadMoreProps<T> {
    mode?: LoadMoreMode;
    list: ResourcesList<T>;
    classPrefix: string;
    // title of the side panel
    title?: string;
    // inPanel: the list is drawn in the narrow side panel
    renderList(items: T[], inPanel: boolean): ReactNode;
}

const InfiniteScroll = <T,>({
    list,
    sx,
    children,
}: {
    list: ResourcesList<T>;
    // the size of the zone, set by where it is drawn
    sx: SxProps<Theme>;
    children: ReactNode;
}) => {
    const hasMore = list.pagination.showMore;
    const { isLoading } = list;
    const onMore = list.pagination.onMore;
    const itemCount = list.items.length;
    const zone = useRef<HTMLDivElement>(null);
    const sentinel = useRef<HTMLDivElement>(null);

    // A new observer per loaded page: it reports at once whether the end of
    // the list is still visible, so a zone taller than the results fills up.
    useEffect(() => {
        if (
            !hasMore ||
            isLoading ||
            !sentinel.current ||
            typeof IntersectionObserver === 'undefined'
        ) {
            return;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    onMore();
                }
            },
            { root: zone.current, rootMargin: '0px 0px 200px 0px' },
        );
        observer.observe(sentinel.current);
        return () => observer.disconnect();
    }, [hasMore, isLoading, onMore, itemCount]);

    return (
        <Box
            ref={zone}
            data-testid="resources-infinite-scroll"
            sx={[
                // the zone scrolls: it is the root of the observer
                { overflowY: 'auto' },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {children}
            <div ref={sentinel} />
            {isLoading && (
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        padding: '16px',
                    }}
                >
                    <CircularProgress size={32} />
                </Box>
            )}
        </Box>
    );
};

const ResourcesSidePanel = <T,>({
    list,
    title,
    renderList,
}: Omit<ResourcesLoadMoreProps<T>, 'mode'>) => {
    const { translate } = useTranslate();
    const [open, setOpen] = useState(false);
    const shown = list.items.length;

    return (
        <>
            {renderList(list.firstItems, false)}
            {list.pagination.total > list.pageSize && (
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        marginTop: '16px',
                    }}
                >
                    <Button variant="contained" onClick={() => setOpen(true)}>
                        {translate('see_all_results', {
                            total: list.pagination.total,
                        })}
                    </Button>
                </Box>
            )}
            <SidePanel
                variant="modal"
                width={480}
                open={open}
                onClose={() => setOpen(false)}
                title={title}
                count={translate('shown_results', {
                    shown,
                    total: list.pagination.total,
                })}
                closeLabel={translate('close')}
                // the infinite scroll is the scroll box: it is the observer root
                bodySx={{
                    padding: 0,
                    overflowY: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {/* the next resources load as the panel scrolls */}
                <InfiniteScroll
                    list={list}
                    sx={{ flex: 1, minHeight: 0, padding: '16px' }}
                >
                    {renderList(list.items, true)}
                </InfiniteScroll>
            </SidePanel>
        </>
    );
};

export const ResourcesLoadMore = <T,>({
    mode: savedMode,
    ...props
}: ResourcesLoadMoreProps<T>) => {
    const { list, classPrefix, renderList } = props;
    const { translate } = useTranslate();
    const mode = toLoadMoreMode(list.isPaginated, savedMode);

    switch (mode) {
        case 'infiniteScroll':
            return (
                <InfiniteScroll list={list} sx={{ maxHeight: '36rem' }}>
                    {renderList(list.items, false)}
                </InfiniteScroll>
            );
        case 'pagination':
            return (
                <>
                    {renderList(list.pageItems, false)}
                    {list.pageCount > 1 && (
                        // a footer of the list, with the resources it shows,
                        // so it is not read as the pagination of the page
                        <Box
                            sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                marginTop: '8px',
                                padding: '8px 4px 0',
                                borderTop: '1px solid',
                                borderColor: 'divider',
                            }}
                        >
                            <Typography variant="body2" color="text.secondary">
                                {translate('resources_range', {
                                    from: list.pageStart + 1,
                                    to: list.pageStart + list.pageItems.length,
                                    total: list.pagination.total,
                                })}
                            </Typography>
                            <Pagination
                                count={list.pageCount}
                                page={list.page + 1}
                                onChange={(_, page) => list.goToPage(page - 1)}
                                size="small"
                                shape="rounded"
                                color="primary"
                            />
                        </Box>
                    )}
                </>
            );
        case 'sidePanel':
            return <ResourcesSidePanel {...props} />;
        default:
            return (
                <>
                    {renderList(list.items, false)}
                    <PaginationButtons
                        classPrefix={classPrefix}
                        {...list.pagination}
                    />
                </>
            );
    }
};
