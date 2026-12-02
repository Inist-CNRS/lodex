import { act, renderHook } from '@testing-library/react';

import { useResourcesPagination } from './useResourcesPagination';

const makeItems = (count: number, withSimilarity = false) =>
    Array.from({ length: count }, (_, i) => ({
        id: `uid:/${i}`,
        ...(withSimilarity ? { similarity: 0.9 - i / 100 } : {}),
    }));

const setup = (
    props: Partial<Parameters<typeof useResourcesPagination>[0]> = {},
) => {
    const filterFormatData = jest.fn();
    const { result, rerender } = renderHook(
        ({ data }) =>
            useResourcesPagination({
                total: 50,
                pageSize: 3,
                allowToLoadMore: true,
                filterFormatData,
                ...props,
                data,
            }),
        { initialProps: { data: props.data ?? makeItems(50) } },
    );
    // the routine answers a request: the view gets the new items
    const receive = (count: number) => rerender({ data: makeItems(count) });
    return { result, filterFormatData, receive };
};

describe('useResourcesPagination', () => {
    it('caps the classic pages at maxResources', () => {
        const { result, filterFormatData, receive } = setup({
            data: makeItems(3),
            maxResources: 7,
        });
        expect(result.current.items).toHaveLength(3);

        act(() => result.current.pagination.onMore());
        expect(filterFormatData).toHaveBeenLastCalledWith({ maxSize: 6 });
        receive(6);

        act(() => result.current.pagination.onMore());
        expect(filterFormatData).toHaveBeenLastCalledWith({ maxSize: 7 });
        receive(7);
        expect(result.current.items).toHaveLength(7);
        expect(result.current.pagination.showMore).toBe(false);
    });

    it('shows only maxResources when it is below the page size', () => {
        const { result } = setup({ pageSize: 6, maxResources: 4 });
        expect(result.current.items).toHaveLength(4);
        expect(result.current.pagination.showMore).toBe(false);
    });

    it('ignores maxResources without load more', () => {
        const { result } = setup({
            data: makeItems(6),
            allowToLoadMore: false,
            maxResources: 2,
        });
        expect(result.current.items).toHaveLength(6);
        expect(result.current.pagination.showMore).toBe(false);
        expect(result.current.pagination.showLess).toBe(false);
    });

    it('removes one page at a time', () => {
        const { result, filterFormatData } = setup({
            data: makeItems(7, true),
            total: 7,
        });
        act(() => result.current.pagination.onMore());
        act(() => result.current.pagination.onMore());
        expect(result.current.items).toHaveLength(7);
        expect(result.current.pagination.showLess).toBe(true);

        act(() => result.current.pagination.onLess());
        expect(result.current.items).toHaveLength(6);

        act(() => result.current.pagination.onLess());
        expect(result.current.items).toHaveLength(3);
        expect(result.current.pagination.showLess).toBe(false);
        expect(filterFormatData).not.toHaveBeenCalled();
    });

    it('does not request the loaded items again after fewer', () => {
        const { result, filterFormatData, receive } = setup({
            data: makeItems(3),
        });
        act(() => result.current.pagination.onMore());
        expect(filterFormatData).toHaveBeenLastCalledWith({ maxSize: 6 });
        receive(6);

        act(() => result.current.pagination.onLess());
        expect(result.current.items).toHaveLength(3);

        act(() => result.current.pagination.onMore());
        expect(filterFormatData).toHaveBeenCalledTimes(1);
        expect(result.current.items).toHaveLength(6);
    });

    it('shows every loaded item when the total is smaller', () => {
        const { result } = setup({ data: makeItems(6), total: 2 });
        act(() => result.current.pagination.onMore());
        expect(result.current.items).toHaveLength(6);
    });

    it('returns the limit as listed', () => {
        const { result } = setup({
            data: makeItems(7, true),
            total: 7,
            maxResources: 5,
        });
        expect(result.current.pagination.total).toBe(5);
    });

    it.each([undefined, NaN])(
        'shows the first page when the response has a %p total',
        (total) => {
            const { result } = setup({
                data: makeItems(10),
                total: total as unknown as number,
                maxResources: 5,
            });
            expect(result.current.items).toHaveLength(3);
            expect(result.current.pagination.showMore).toBe(true);
        },
    );
});
