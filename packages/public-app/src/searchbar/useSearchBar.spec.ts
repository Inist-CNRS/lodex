import { act, renderHook } from '@testing-library/react';
import useSearchBar from './useSearchBar';

describe('useSearchBar', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('should keep the query empty when the user erases it before the search is sent', () => {
        const { result } = renderHook(
            ({ defaultQuery }) => useSearchBar(defaultQuery, jest.fn()),
            { initialProps: { defaultQuery: 'foo bar' } },
        );

        // @ts-expect-error TS2349
        act(() => result.current[1](''));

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
