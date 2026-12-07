import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import fetch from '@lodex/frontend-common/fetch/fetch';
import { useGetAnnotations } from './useGetAnnotations';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
            {children}
        </QueryClientProvider>
    </MemoryRouter>
);

describe('useGetAnnotations', () => {
    it('keeps the current page while the next one loads, so that the grid stays', async () => {
        (fetch as jest.Mock)
            .mockResolvedValueOnce({ response: { data: [], fullTotal: 100 } })
            .mockReturnValueOnce(new Promise(() => {}));
        const { result, rerender } = renderHook(
            ({ page }) =>
                useGetAnnotations({
                    page,
                    perPage: 25,
                    sortBy: 'createdAt',
                    sortDir: 'desc',
                    filter: {},
                }),
            { wrapper, initialProps: { page: 0 } },
        );
        await waitFor(() => expect(result.current.data?.fullTotal).toBe(100));

        rerender({ page: 1 });

        await waitFor(() => expect(result.current.isFetching).toBe(true));
        expect(result.current.data?.fullTotal).toBe(100);
    });
});
