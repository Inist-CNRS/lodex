import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
    Box,
    Button,
    CircularProgress,
    Drawer,
    IconButton,
    Pagination,
    Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { useTranslate } from '../../../i18n/I18NContext';
import { PaginationButtons } from './SimilarityParts';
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

const InfiniteScroll = ({
    hasMore,
    isLoading,
    onMore,
    itemCount,
    children,
}: {
    hasMore: boolean;
    isLoading: boolean;
    onMore(): void;
    itemCount: number;
    children: ReactNode;
}) => {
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
            sx={{ maxHeight: '36rem', overflowY: 'auto' }}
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

const SidePanel = <T,>({
    list,
    classPrefix,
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
            <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
                <Box
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                    sx={{
                        width: { xs: '100vw', sm: 480 },
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '16px 24px',
                            borderBottom: 1,
                            borderColor: 'divider',
                        }}
                    >
                        <div>
                            {title && (
                                <Typography variant="h6" component="h2">
                                    {title}
                                </Typography>
                            )}
                            <Typography variant="body2" color="text.secondary">
                                {translate('shown_results', {
                                    shown,
                                    total: list.pagination.total,
                                })}
                            </Typography>
                        </div>
                        <IconButton
                            aria-label={translate('close')}
                            onClick={() => setOpen(false)}
                        >
                            <CloseIcon />
                        </IconButton>
                    </Box>
                    <Box
                        sx={{
                            flex: 1,
                            overflowY: 'auto',
                            padding: '16px',
                            // the white cards on grey, as in the charts side panel
                            backgroundColor: 'var(--neutral-dark-very-light)',
                        }}
                    >
                        {renderList(list.items, true)}
                        <PaginationButtons
                            classPrefix={classPrefix}
                            {...list.pagination}
                        />
                    </Box>
                </Box>
            </Drawer>
        </>
    );
};

export const ResourcesLoadMore = <T,>({
    mode: savedMode = 'button',
    ...props
}: ResourcesLoadMoreProps<T>) => {
    const { list, classPrefix, renderList } = props;
    const { translate } = useTranslate();
    // "Allow to load more" unticked after a mode was chosen: nothing more
    // to load, so no pagination nor side panel promising the other results
    const mode = list.isPaginated ? savedMode : 'button';

    switch (mode) {
        case 'infiniteScroll':
            return (
                <InfiniteScroll
                    hasMore={list.pagination.showMore}
                    isLoading={list.isLoading}
                    onMore={list.pagination.onMore}
                    itemCount={list.items.length}
                >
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
            return <SidePanel {...props} />;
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
