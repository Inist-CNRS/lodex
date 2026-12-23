import { useEffect } from 'react';
import { connect } from 'react-redux';

import { Box, Stack, useMediaQuery } from '@mui/material';
import SearchBar from '../searchbar/SearchBar';
import ToggleFacetsButton from '../searchbar/ToggleFacetsButton';
import useSearchBar from '../searchbar/useSearchBar';
import stylesToClassName from '@lodex/frontend-common/utils/stylesToClassName';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { fromSearch } from '../selectors';
import AnnotationsFilter from './AnnotationsFilter';
import { search as searchAction, searchAnnotations } from './reducer';
import VisitedResourcesFilter from './VisitedResourcesFilter';
import { useCanAnnotate } from '../annotation/useCanAnnotate';

const styles = stylesToClassName(
    {
        toggleFacetsButton: {
            '@media (min-width: 992px)': {
                display: 'none !important',
            },
        },
    },
    'search-searchbar',
);

type SearchSearchBarComponentProps = {
    p: unknown;
    hasSearchableFields: boolean;
    search(...args: unknown[]): unknown;
    defaultQuery?: string;
    onToggleFacets(...args: unknown[]): unknown;
    withFacets?: boolean;
    resetAnnotationFilter(...args: unknown[]): unknown;
};

export const SearchSearchBarComponent = ({
    defaultQuery = '',
    search,
    hasSearchableFields,
    onToggleFacets,
    withFacets,
    resetAnnotationFilter,
}: SearchSearchBarComponentProps) => {
    const matches = useMediaQuery('@media (max-width: 991.5px)', {
        noSsr: true,
    });

    const showToggleFacetButton = matches && withFacets;

    const [localQuery, handleSearch, handleClearSearch] = useSearchBar(
        defaultQuery,
        search,
    );

    const canAnnotate = useCanAnnotate();

    useEffect(() => {
        if (!canAnnotate) {
            resetAnnotationFilter();
        }
    }, [canAnnotate, resetAnnotationFilter]);

    if (!hasSearchableFields) {
        return null;
    }

    // stacked: it sits in the narrow filters panel of the search page
    return (
        <Stack sx={{ gap: '12px' }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: '8px' }}>
                <Box sx={{ flex: 1 }}>
                    <SearchBar
                        // @ts-expect-error TS2322
                        className="search-searchbar"
                        value={localQuery}
                        // @ts-expect-error TS7006
                        onChange={(e) => handleSearch(e.target.value)}
                        onClear={handleClearSearch}
                    />
                </Box>
                {showToggleFacetButton && (
                    <ToggleFacetsButton
                        onChange={onToggleFacets}
                        // @ts-expect-error TS2339
                        className={styles.toggleFacetsButton}
                    />
                )}
            </Stack>
            <VisitedResourcesFilter />
            {canAnnotate && <AnnotationsFilter />}
        </Stack>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    hasSearchableFields: fromFields.hasSearchableFields(state),
    defaultQuery: fromSearch.getQuery(state),
});

const mapDispatchToProps = {
    // @ts-expect-error TS7006
    search: (value) => searchAction({ query: value }),
    resetAnnotationFilter: () => searchAnnotations({ mode: null }),
};

export default connect(
    mapStateToProps,
    mapDispatchToProps,
)(SearchSearchBarComponent);
