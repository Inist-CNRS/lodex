import debounce from 'lodash/debounce';
import { useCallback, useEffect, useState } from 'react';

const DEBOUNCE_TIMEOUT = 500;

const useSearchBar = (
    defaultQuery = '',
    onSearch = () => {},
    onSearchClear = () => {},
    debounceTimeout = DEBOUNCE_TIMEOUT,
) => {
    const [query, setQuery] = useState(defaultQuery || '');

    const debouncedSearch = useCallback(
        debounce((value) => {
            // @ts-expect-error TS2554
            onSearch(value);
        }, debounceTimeout),
        [],
    );

    // Only react to a new defaultQuery: re-running when the user empties the
    // field would restore the stale store value before the debounced search lands.
    useEffect(() => {
        if (!defaultQuery) {
            return;
        }
        setQuery((current) => current || defaultQuery);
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
