import { act, renderHook } from '@testing-library/react';
import useSearchBar from './useSearchBar';

describe('useSearchBar', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('should keep the query empty once the debounced search is sent', () => {
        const onSearch = jest.fn();
        const { result, rerender } = renderHook(
            ({ defaultQuery }) => useSearchBar(defaultQuery, onSearch),
            { initialProps: { defaultQuery: 'foo bar' } },
        );

        // @ts-expect-error TS2349
        act(() => result.current[1](''));
        expect(result.current[0]).toBe('');

        act(() => jest.advanceTimersByTime(500));
        expect(onSearch).toHaveBeenCalledWith('');

        rerender({ defaultQuery: '' });
        expect(result.current[0]).toBe('');
    });

    it('should take the default query when it arrives after the first render', () => {
        const { result, rerender } = renderHook(
            ({ defaultQuery }) => useSearchBar(defaultQuery, jest.fn()),
            { initialProps: { defaultQuery: '' } },
        );

        rerender({ defaultQuery: 'foo' });

        expect(result.current[0]).toBe('foo');
    });
});
