import {
    useState,
    useCallback,
    useRef,
    useEffect,
    type ChangeEvent,
} from 'react';
import { connect } from 'react-redux';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import compose from 'recompose/compose';
import {
    Box,
    Divider,
    TextField,
    Checkbox,
    FormControlLabel,
    InputAdornment,
    CircularProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

import { fromFacet } from '../selectors';
import FacetValueItem, {
    facetCheckboxLabelSx,
    facetCheckboxSx,
} from './FacetValueItem';
import Pagination from '@lodex/frontend-common/components/Pagination';
import SortButton from '@lodex/frontend-common/components/SortButton';
import FacetActionsContext from './FacetActionsContext';
import FacetValueAll from './FacetValueAll';

const DEBOUNCE_DELAY = 300;
const LOADING_DELAY = 200;

// checkbox: 20px icon + 2 × 4px padding, then the 8px gap
const LABEL_OFFSET = '36px';

const styles = {
    list: {
        padding: '1rem',
    },
    filter: {
        marginBottom: '4px',
        '& .MuiOutlinedInput-root': {
            borderRadius: '8px',
            backgroundColor: 'var(--background-default)',
        },
    },
    listHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingLeft: LABEL_OFFSET,
        '& .MuiButton-root': {
            minWidth: 0,
            padding: '2px 0',
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: 'text.secondary',
        },
        '& .MuiButton-root .MuiSvgIcon-root': {
            fontSize: '0.9rem',
            marginLeft: '2px',
        },
    },
};

const onPageChange =
    // @ts-expect-error TS7006
    (changeFacetValue, filter, name) => (currentPage, perPage) =>
        changeFacetValue({
            name,
            currentPage,
            perPage,
            filter,
        });

/* Hook to manage the filter with debounce and cancellation */
export const useDebouncedSearch = (
    changeFacetValue: (facetValue: {
        name: string;
        currentPage: number;
        perPage: number;
        filter: string;
    }) => void,
    name: string,
    perPage: number,
    initialFilter: string,
) => {
    const [localFilter, setLocalFilter] = useState<string>(initialFilter);
    const [isSearching, setIsSearching] = useState(false);
    const debounceTimeoutRef = useRef(null);
    const abortControllerRef = useRef(null);

    useEffect(() => {
        setLocalFilter(initialFilter);
    }, [initialFilter]);

    const performSearch = useCallback(
        (filterValue: string) => {
            if (abortControllerRef.current) {
                // @ts-expect-error TS2339
                abortControllerRef.current.abort();
            }

            const trimmedValue = filterValue.trim();
            if (trimmedValue.length === 0) {
                setIsSearching(false);
                changeFacetValue({
                    name,
                    currentPage: 0,
                    perPage,
                    filter: filterValue,
                });
                return;
            }

            setIsSearching(true);
            // @ts-expect-error TS2322
            abortControllerRef.current = new AbortController();

            changeFacetValue({
                name,
                currentPage: 0,
                perPage,
                filter: filterValue,
            });

            setTimeout(() => {
                setIsSearching(false);
            }, LOADING_DELAY);
        },
        [changeFacetValue, name, perPage],
    );

    const debouncedSearch = useCallback(
        (filterValue: string) => {
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
            // @ts-expect-error TS2322
            debounceTimeoutRef.current = setTimeout(() => {
                performSearch(filterValue);
            }, DEBOUNCE_DELAY);
        },
        [performSearch],
    );

    const handleFilterChange = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            const newValue = e.target.value;
            setLocalFilter(newValue);

            if (newValue === '') {
                if (debounceTimeoutRef.current) {
                    clearTimeout(debounceTimeoutRef.current);
                }
                performSearch(newValue);
            } else {
                debouncedSearch(newValue);
            }
        },
        [debouncedSearch, performSearch],
    );

    useEffect(() => {
        return () => {
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current);
            }
            if (abortControllerRef.current) {
                // @ts-expect-error TS2339
                abortControllerRef.current.abort();
            }
        };
    }, []);

    return {
        localFilter,
        isSearching,
        handleFilterChange,
    };
};

// @ts-expect-error TS7006
const onInvertChange = (invertFacet, name) => (_, inverted) =>
    invertFacet({ name, inverted });

// @ts-expect-error TS7006
const onSortChange = (sortFacetValue, name) => (nextSortBy) =>
    sortFacetValue({
        name,
        nextSortBy,
    });

interface FacetValueListProps {
    facetValues: { value: string }[];
    name: string;
    label: string;
    filter: string;
    inverted: boolean;
    total: number;
    currentPage: number;
    perPage: number;
    sort: {
        sortBy?: string;
        sortDir?: 'ASC' | 'DESC';
    };
    p?: unknown;
    page: 'dataset' | 'search';
    changeFacetValue(...args: unknown[]): unknown;
    invertFacet(...args: unknown[]): unknown;
    sortFacetValue(...args: unknown[]): unknown;
}

export const FacetValueList = ({
    name,
    label,
    facetValues,
    total,
    currentPage,
    perPage,
    filter,
    inverted,
    sort,
    page,
    changeFacetValue,
    invertFacet,
    sortFacetValue,
}: FacetValueListProps) => {
    const { translate } = useTranslate();
    const { localFilter, isSearching, handleFilterChange } = useDebouncedSearch(
        changeFacetValue,
        name,
        perPage,
        filter,
    );

    return (
        <div className="facet-value-list" style={styles.list}>
            <TextField
                placeholder={translate('filter_value', { field: label })}
                value={localFilter}
                fullWidth
                size="small"
                onChange={handleFilterChange}
                sx={styles.filter}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                        </InputAdornment>
                    ),
                    endAdornment: isSearching && (
                        <InputAdornment position="end">
                            <CircularProgress size={16} />
                        </InputAdornment>
                    ),
                }}
            />
            <FormControlLabel
                sx={facetCheckboxLabelSx}
                control={
                    <Checkbox
                        size="small"
                        sx={facetCheckboxSx}
                        checked={inverted}
                        onChange={onInvertChange(invertFacet, name)}
                        className="exclude-facet"
                    />
                }
                label={translate('exclude')}
            />
            {/* !important: the themes reset the margins of the hr */}
            <Divider sx={{ margin: '8px 0 !important' }} />
            <div>
                <Box sx={styles.listHeader}>
                    <SortButton
                        name="value"
                        sortDir={sort.sortDir}
                        sortBy={sort.sortBy}
                        sort={onSortChange(sortFacetValue, name)}
                    >
                        {translate('value')}
                    </SortButton>
                    <SortButton
                        name="count"
                        sortDir={sort.sortDir}
                        sortBy={sort.sortBy}
                        sort={onSortChange(sortFacetValue, name)}
                    >
                        {translate('count')}
                    </SortButton>
                </Box>
                <div>
                    {/* @ts-expect-error TS2322 */}
                    {filter && <FacetValueAll name={name} page={page} />}
                    {facetValues.map((facetValue) => {
                        return (
                            <FacetValueItem
                                key={facetValue.value}
                                // @ts-expect-error TS2322
                                name={name}
                                facetValue={facetValue}
                                page={page}
                            />
                        );
                    })}
                </div>
            </div>
            <Pagination
                column
                total={total}
                currentPage={currentPage}
                perPage={perPage}
                onChange={onPageChange(changeFacetValue, filter, name)}
            />
        </div>
    );
};

// @ts-expect-error TS7006
export const ConnectFacetValueList = (props) => (
    <FacetActionsContext.Consumer>
        {/* @ts-expect-error TS2339 */}
        {({ changeFacetValue, invertFacet, sortFacetValue }) => (
            <FacetValueList
                {...props}
                changeFacetValue={changeFacetValue}
                invertFacet={invertFacet}
                sortFacetValue={sortFacetValue}
            />
        )}
    </FacetActionsContext.Consumer>
);

// @ts-expect-error TS7006
const mapStateToProps = (state, { name, page }) => {
    const selectors = fromFacet(page);

    return {
        facetValues: selectors.getFacetValues(state, name),
        total: selectors.getFacetValuesTotal(state, name),
        currentPage: selectors.getFacetValuesPage(state, name),
        perPage: selectors.getFacetValuesPerPage(state, name),
        filter: selectors.getFacetValuesFilter(state, name),
        inverted: selectors.isFacetValuesInverted(state, name),
        sort: selectors.getFacetValuesSort(state, name),
    };
};

export default compose(connect(mapStateToProps))(ConnectFacetValueList);
