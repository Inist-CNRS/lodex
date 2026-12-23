import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Skeleton, Stack } from '@mui/material';

import AdminOnlyAlert from '@lodex/frontend-common/components/AdminOnlyAlert';
import { SidePanel } from '@lodex/frontend-common/components/SidePanel';
import { preLoadPublication } from '@lodex/frontend-common/fields/reducer';
import type { Field } from '@lodex/frontend-common/fields/types';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { SEARCH_PANE_WIDTH } from '@lodex/frontend-common/search/SearchPaneContext';
import { useSearchPaneContext } from '@lodex/frontend-common/search/useSearchPaneContext';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { NAV_BAR_HEIGHT } from '../menu/navBarLayout';
import { facetActions, loadMore, search } from '../search/reducer';
import SearchResult from '../search/SearchResult';
import { fromDataset, fromSearch } from '../selectors';

// the resources of the graph page's search and facets, in the side panel
export const BrowseResult = () => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const { browsing, clearFilters } = useSearchPaneContext();

    const loading: boolean = useSelector(fromSearch.isLoading);
    const results: { uri: string }[] = useSelector(fromSearch.getDataset);
    const total: number = useSelector(fromSearch.getTotal);
    const fieldNames: {
        uri?: string;
        title?: string;
        description?: string;
    } = useSelector(fromSearch.getFieldNames);
    const fields: Field[] = useSelector(fromFields.getFields);
    const searchTerm = useSelector(fromDataset.getFilter);
    const facetsValues = useSelector(fromDataset.getFacetsValues);
    const appliedFacets = useSelector(fromDataset.getAppliedFacets);
    const invertedFacets = useSelector(fromDataset.getInvertedFacets);
    const openedFacets = useSelector(fromDataset.getOpenedFacets);

    useEffect(() => {
        if (!browsing) {
            return;
        }
        dispatch(
            facetActions.setFacets({
                facetsValues,
                appliedFacets,
                invertedFacets,
                openedFacets,
            }),
        );
        dispatch(preLoadPublication());
        dispatch(search({ query: searchTerm || '' }));
    }, [
        browsing,
        dispatch,
        searchTerm,
        facetsValues,
        appliedFacets,
        invertedFacets,
        openedFacets,
    ]);

    const noOverviewField =
        !loading &&
        Object.values(fieldNames).filter(Boolean).length === 1 &&
        fieldNames.uri === 'uri';
    const noResults = !loading && !noOverviewField && results.length === 0;

    return (
        <SidePanel
            variant="persistent"
            open={browsing}
            width={SEARCH_PANE_WIDTH}
            PaperProps={{
                className: 'browse-result-pane',
                // stops above the fixed menu: the last results and "load more" stay reachable
                sx: { height: `calc(100% - ${NAV_BAR_HEIGHT}px)` },
            }}
            sx={{
                position: 'relative',
                zIndex: 1100,
            }}
            title={translate('browse_results')}
            count={
                loading && results.length === 0 ? (
                    <Skeleton height={16} width={80} />
                ) : (
                    <span className="browse-result-count">
                        {translate('istex_total', { total })}
                    </span>
                )
            }
            onClose={clearFilters}
            closeLabel={translate('close')}
        >
            <Stack sx={{ gap: '0.125rem' }}>
                {noOverviewField && (
                    <AdminOnlyAlert>
                        {translate('no_overview_field_error')}
                    </AdminOnlyAlert>
                )}
                {noResults && (
                    <div>
                        <strong>{translate('no_result')}</strong>
                        <div>{translate('no_result_details')}</div>
                    </div>
                )}
                {!noOverviewField &&
                    results.map((record) => (
                        <SearchResult
                            key={record.uri}
                            result={record}
                            fields={fields}
                            fieldNames={fieldNames}
                        />
                    ))}

                {loading &&
                    new Array(10)
                        .fill(null)
                        .map((_, index) => (
                            <Skeleton key={index} height={72} />
                        ))}

                {!noOverviewField && results.length < total && (
                    <Button
                        className="load-more"
                        variant="contained"
                        color="primary"
                        fullWidth
                        onClick={() => dispatch(loadMore())}
                        disabled={loading}
                    >
                        {translate('search_load_more')}
                    </Button>
                )}
            </Stack>
        </SidePanel>
    );
};
