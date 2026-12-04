import debounce from 'lodash/debounce';
import { useCallback, useEffect, useRef, useState } from 'react';

const DEBOUNCE_TIMEOUT = 500;

const useSearchBar = (
    defaultQuery = '',
    onSearch = () => {},
    onSearchClear = () => {},
    debounceTimeout = DEBOUNCE_TIMEOUT,
) => {
    const [query, setQuery] = useState(defaultQuery || '');
    // Last query known to match the store: the one this hook sent, or the one
    // it took from the store.
    const syncedQuery = useRef(defaultQuery || '');

    const debouncedSearch = useCallback(
        debounce((value) => {
            syncedQuery.current = value;
            // @ts-expect-error TS2554
            onSearch(value);
        }, debounceTimeout),
        [],
    );

    useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

    // Follow the store only when its query changed outside the field: its own
    // debounced search coming back must not overwrite what the user typed since.
    useEffect(() => {
        const storeQuery = defaultQuery || '';
        if (storeQuery === syncedQuery.current) {
            return;
        }
        syncedQuery.current = storeQuery;
        setQuery(storeQuery);
    }, [defaultQuery]);

    // @ts-expect-error TS7006
    const search = (value) => {
        setQuery(value);
        debouncedSearch(value);
    };

    const clearSearch = () => {
        search('');
        onSearchClear();
    };

    return [query, search, clearSearch];
};

export default useSearchBar;
