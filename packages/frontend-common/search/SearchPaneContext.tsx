import { Box, useTheme } from '@mui/material';
import isEqual from 'lodash/isEqual';
import {
    createContext,
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactElement,
    type ReactNode,
} from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router';
import { fromFacet } from '../../public-app/src/selectors';

export const SEARCH_PANE_WIDTH = 384;

export const SearchPaneContext = createContext<
    SearchPaneContextType | undefined
>(undefined);

export type FieldFilter = {
    fieldName: string;
    value: string | string[] | null;
    label?: string;
};

export type SearchPaneFilter = FieldFilter[];

export type SearchPaneContextType = {
    filters: SearchPaneFilter;
    // the pane lists every resource of the current search and facets
    browsing: boolean;
    browse(): void;
    selectOne(filter: FieldFilter): void;
    selectMany(filters: FieldFilter[]): void;
    clearFilters(): void;
};

const defaultFilters: SearchPaneFilter = [];

export function SearchPaneContextProvider({
    children,
    resultsPane,
}: SearchPaneContextProviderProps): ReactElement {
    const { pathname } = useLocation();
    const [filters, setFilters] = useState<SearchPaneFilter>(defaultFilters);
    const [browsing, setBrowsing] = useState(false);
    const theme = useTheme();

    const facets: Record<
        string,
        { value: string; count: number; id: string }[]
    > = useSelector(fromFacet('dataset').getAppliedFacets);

    useEffect(() => {
        setFilters([]);
    }, [facets]);

    const handleClear = useCallback(() => {
        setFilters(defaultFilters);
        setBrowsing(false);
    }, []);

    const handleBrowse = useCallback(() => {
        setFilters(defaultFilters);
        setBrowsing(true);
    }, []);

    const handleSelectOne = useCallback(
        (filter: FieldFilter) => {
            setBrowsing(false);
            if (
                filters.length === 1 &&
                filters[0].fieldName === filter.fieldName &&
                isEqual(filters[0].value, filter.value)
            ) {
                setFilters(defaultFilters);
            } else {
                setFilters([filter]);
            }
        },
        [filters],
    );

    const handleSelectMany = useCallback((filters: FieldFilter[]) => {
        setBrowsing(false);
        setFilters(filters);
    }, []);

    const contextValue = useMemo<SearchPaneContextType | undefined>(() => {
        return {
            filters,
            browsing,
            browse: handleBrowse,
            selectOne: handleSelectOne,
            selectMany: handleSelectMany,
            clearFilters: handleClear,
        };
    }, [
        filters,
        browsing,
        handleBrowse,
        handleSelectOne,
        handleSelectMany,
        handleClear,
    ]);

    useEffect(() => {
        setFilters(defaultFilters);
        setBrowsing(false);
    }, [pathname]);

    const isOpen = filters.length > 0 || browsing;

    return (
        <SearchPaneContext.Provider value={contextValue}>
            <Box
                sx={{
                    marginRight: isOpen ? `${SEARCH_PANE_WIDTH}px` : 0,
                    transition: theme.transitions.create('margin', {
                        easing: theme.transitions.easing.easeOut,
                        duration: theme.transitions.duration.enteringScreen,
                    }),
                }}
            >
                {children}
            </Box>
            {resultsPane}
        </SearchPaneContext.Provider>
    );
}

export type SearchPaneContextProviderProps = {
    children: ReactNode;
    resultsPane: ReactElement;
};
