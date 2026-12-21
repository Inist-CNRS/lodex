import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SiteGenerationView } from '@lodex/common';
import { getSiteGeneration } from '../api/siteGeneration';
import { io } from 'socket.io-client';
import {
    useImportProgress,
    useSiteGeneration,
    useSiteGenerationPush,
} from './useSiteGeneration';

jest.mock('react-redux', () => ({ useSelector: () => true }));
jest.mock('socket.io-client', () => ({ io: jest.fn() }));
jest.mock('../api/siteGeneration', () => ({
    getSiteGeneration: jest.fn(),
    relaunchSiteGeneration: jest.fn(),
    stopSiteGeneration: jest.fn(),
}));

const build = (status: SiteGenerationView['status']): SiteGenerationView => ({
    status,
    phase: 'data',
    steps: [],
    launch: null,
});

// react-query notifies its observers on a later tick
const flushNotifications = () => new Promise((resolve) => setTimeout(resolve));

describe('useSiteGeneration', () => {
    it('shows a held generation in every view until released', async () => {
        const failed = build('error');
        (getSiteGeneration as jest.Mock).mockResolvedValue({
            generation: failed,
        });
        const queryClient = new QueryClient();
        const wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={queryClient}>
                {children}
            </QueryClientProvider>
        );
        // the view retrying, and another one (the page, the app's dialog)
        const { result } = renderHook(
            () => ({
                retrying: useSiteGeneration(),
                other: useSiteGeneration(),
            }),
            { wrapper },
        );
        await waitFor(() =>
            expect(result.current.other.generation).toEqual(failed),
        );

        act(() => result.current.retrying.hold(failed));
        // the stop of the retry, pushed before the relaunch answers
        const stopped = { generation: build('stopped') };
        (getSiteGeneration as jest.Mock).mockResolvedValue(stopped);
        await act(async () => {
            queryClient.setQueryData(['site-generation', true], stopped);
            await flushNotifications();
        });
        expect(result.current.other.generation).toEqual(failed);

        await act(async () => {
            result.current.retrying.hold(undefined);
            await flushNotifications();
        });
        expect(result.current.other.generation?.status).toBe('stopped');
    });

    it.each([
        ['answered', () => Promise.resolve({ generation: null })],
        // a refused session is not retried
        ['refused', () => Promise.reject({ code: 401 })],
    ])('is settled once the query %s', async (_, answer) => {
        (getSiteGeneration as jest.Mock).mockImplementation(answer);
        const queryClient = new QueryClient();
        const { result } = renderHook(() => useSiteGeneration(), {
            wrapper: ({ children }: { children: ReactNode }) => (
                <QueryClientProvider client={queryClient}>
                    {children}
                </QueryClientProvider>
            ),
        });
        expect(result.current.isSettled).toBe(false);
        await waitFor(() => expect(result.current.isSettled).toBe(true));
    });

    it('reads the import progress pushed on the one socket of the app', async () => {
        const handlers: Record<string, (data: unknown) => void> = {};
        (io as jest.Mock).mockReturnValue({
            on: (event: string, handler: (data: unknown) => void) => {
                handlers[event] = handler;
            },
            disconnect: jest.fn(),
        });
        sessionStorage.setItem('lodex-dbName', 'lodex');
        const queryClient = new QueryClient();
        const wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={queryClient}>
                {children}
            </QueryClientProvider>
        );
        const { result } = renderHook(
            () => {
                useSiteGenerationPush();
                // the page of the wizard and the popup of a data add
                return [useImportProgress(), useImportProgress()];
            },
            { wrapper },
        );

        await act(async () => {
            handlers['lodex_default-progress']({
                type: 'import',
                status: 'IMPORT_RUNNING',
                progress: 12,
            });
            await flushNotifications();
        });
        const progress = { status: 'IMPORT_RUNNING', lines: 12 };
        expect(result.current).toEqual([progress, progress]);

        await act(async () => {
            handlers['lodex_default-progress']({
                type: 'enricher',
                status: 'ENRICHING',
                progress: 3,
                target: 10,
            });
            await flushNotifications();
        });
        // an enrichment is not an import
        expect(result.current).toEqual([null, null]);
        expect(io).toHaveBeenCalledTimes(1);
    });
});
