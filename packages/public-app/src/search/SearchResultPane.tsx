import { SidePanel } from '@lodex/frontend-common/components/SidePanel';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { SEARCH_PANE_WIDTH } from '@lodex/frontend-common/search/SearchPaneContext';
import { useSearchPaneContext } from '@lodex/frontend-common/search/useSearchPaneContext';
import { Button, Skeleton, Stack } from '@mui/material';
import { NAV_BAR_HEIGHT } from '../menu/navBarLayout';
import SearchResult from './SearchResult';
import { useListSearchResult } from './useListSearchResult';

export function SearchResultPane() {
    const { translate } = useTranslate();
    const { filters, clearFilters } = useSearchPaneContext();

    const {
        isListSearchResultPending,
        totalSearchResult,
        searchResult,
        fields,
        fieldNames,
        fetchMoreResults,
    } = useListSearchResult(filters);

    return (
        <SidePanel
            variant="persistent"
            open={!!filters?.length}
            width={SEARCH_PANE_WIDTH}
            PaperProps={{
                className: 'search-result-pane',
                // stops above the fixed menu: the last results and "load more" stay reachable
                sx: { height: `calc(100% - ${NAV_BAR_HEIGHT}px)` },
            }}
            sx={{
                position: 'relative',
                zIndex: 1100,
            }}
            title={filters
                .map((filter) =>
                    Array.isArray(filter?.value)
                        ? filter.value.join(',')
                        : filter?.label ?? filter?.value,
                )
                .join(' × ')}
            count={
                totalSearchResult === 0 && isListSearchResultPending ? (
                    <Skeleton height={16} width={80} />
                ) : (
                    translate('istex_total', {
                        total: totalSearchResult,
                    })
                )
            }
            onClose={clearFilters}
            closeLabel={translate('close')}
        >
            <Stack sx={{ gap: '0.125rem' }}>
                {searchResult.map((record) => (
                    <SearchResult
                        key={record.uri}
                        result={record}
                        closeDrawer={() => {}}
                        fields={fields}
                        fieldNames={fieldNames}
                    />
                ))}

                {isListSearchResultPending &&
                    new Array(10)
                        .fill(null)
                        .map((_, index) => (
                            <Skeleton key={index} height={72} />
                        ))}

                <Button
                    variant="contained"
                    color="primary"
                    fullWidth
                    onClick={() => fetchMoreResults()}
                    disabled={
                        isListSearchResultPending ||
                        searchResult.length >= totalSearchResult
                    }
                >
                    {translate('search_load_more')}
                </Button>
            </Stack>
        </SidePanel>
    );
}
