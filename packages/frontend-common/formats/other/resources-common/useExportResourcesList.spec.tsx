import qs from 'qs';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { toast } from '@lodex/common';

import fetch from '../../../fetch/fetch';
import downloadFile from '../../../utils/downloadFile';
import { useExportResourcesList } from './useExportResourcesList';

jest.mock('../../../fetch/fetch');
jest.mock('../../../utils/downloadFile');
jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));
const routine = '/api/run/similar';
const graphRoutine = '/api/run/graph-similar';
const mockFieldFormat = {
    name: 'resourcesGrid',
    args: { params: { orderBy: 'value/asc' } },
};
let mockState: Record<string, unknown> = {};
const makeState = (dataset?: Record<string, unknown>) => ({
    fields: {
        list: ['similar'],
        byName: {
            similar: { name: 'similar', position: 1, format: mockFieldFormat },
        },
    },
    characteristic: { characteristics: [{ similar: graphRoutine }] },
    ...(dataset ? { dataset } : {}),
});
jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useStore: () => ({ getState: () => mockState }),
}));
let mockPathname = '/uid:/me';
jest.mock('react-router', () => ({
    ...jest.requireActual('react-router'),
    useLocation: () => ({ pathname: mockPathname }),
}));
jest.mock('../../../i18n/I18NContext', () => ({
    ...jest.requireActual('../../../i18n/I18NContext'),
    useTranslate: () => ({
        translate: (key: string, options?: Record<string, unknown>) =>
            options ? `${key} ${JSON.stringify(options)}` : key,
        locale: 'en',
    }),
}));
jest.mock('../../../getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));

const mockFetch = fetch as unknown as jest.Mock;
const mockDownload = downloadFile as unknown as jest.Mock;

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const items = (n: number, similarity = false) =>
    Array.from({ length: n }, (_, i) => ({
        id: `uid:/${i}`,
        ...(similarity ? { similarity: 1 - i / 100 } : {}),
    }));

const collectionField = {
    name: 'similar',
    scope: 'collection',
    format: { name: 'resourcesGrid' },
};
const datasetField = { ...collectionField, scope: 'dataset' };

const setup = (args: Record<string, unknown>) =>
    renderHook(
        () =>
            useExportResourcesList({
                field: collectionField,
                resource: { uri: 'uid:/me', similar: routine },
                data: items(10),
                total: 10,
                allowToLoadMore: false,
                ...args,
            } as never),
        { wrapper },
    );

// exportList fires the mutation: wait until it settles
const exportCsv = async (result: {
    current: { exportList(id: string): void };
}) => {
    act(() => result.current.exportList('csv'));
    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
};

const lastPost = () => {
    const [request, mode] = mockFetch.mock.calls.at(-1)!;
    return { request, mode, body: JSON.parse(request.body) };
};

describe('useExportResourcesList', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        queryClient = new QueryClient();
        mockState = makeState();
        mockPathname = '/uid:/me';
        mockFetch.mockResolvedValue({
            response: new Blob(['a']),
            filename: 'export.csv',
        });
    });

    it('posts the loaded items when they carry a similarity, without refetching', async () => {
        const { result } = setup({
            data: items(5, true),
            total: 500,
            allowToLoadMore: true,
        });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        const { request, mode, body } = lastPost();
        expect(request.url).toBe('/api/export/resources/csv');
        expect(request.method).toBe('POST');
        expect(mode).toBe('blob');
        expect(body.uris).toEqual(items(5).map((i) => i.id));
        expect(body.similarities['uid:/1']).toBe(0.99);
        expect(body.resourceUri).toBe('uid:/me');
        expect(Object.keys(body.labels).sort()).toEqual(
            [
                'exportDate',
                'instance',
                'instanceLink',
                'resource',
                'resourceLink',
                'similarity',
            ].sort(),
        );
        expect(mockDownload).toHaveBeenCalledWith(
            expect.anything(),
            'export.csv',
        );
    });

    it('refetches up to total when load more paginates the list', async () => {
        mockFetch.mockResolvedValueOnce({
            response: { items: items(240), total: 240 },
        });
        const { result } = setup({ total: 240, allowToLoadMore: true });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(2);
        const get = mockFetch.mock.calls[0][0];
        expect(get.url).toContain('/api/run/similar?');
        expect(get.url).toContain('maxSize=240');
        expect(get.url).toContain('uri=');
        expect(lastPost().body.uris).toHaveLength(240);
        expect(toast).not.toHaveBeenCalled();
    });

    it('refetches up to maxResources', async () => {
        mockFetch.mockResolvedValueOnce({
            response: { items: items(20), total: 240 },
        });
        const { result } = setup({
            total: 240,
            allowToLoadMore: true,
            maxResources: 20,
        });
        await exportCsv(result);

        expect(mockFetch.mock.calls[0][0].url).toContain('maxSize=20');
        expect(lastPost().body.uris).toHaveLength(20);
        expect(toast).not.toHaveBeenCalled();
    });

    it('exports only maxResources of the loaded items', async () => {
        const { result } = setup({
            data: items(6),
            total: 6,
            allowToLoadMore: true,
            maxResources: 4,
        });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(lastPost().body.uris).toEqual([
            'uid:/0',
            'uid:/1',
            'uid:/2',
            'uid:/3',
        ]);
    });

    it.each([undefined, NaN])(
        'posts the loaded items when the routine sends a %p total',
        async (total) => {
            const { result } = setup({
                data: items(6),
                total,
                allowToLoadMore: true,
                maxResources: 20,
            });
            await exportCsv(result);

            expect(mockFetch).toHaveBeenCalledTimes(1);
            expect(lastPost().body.uris).toHaveLength(6);
        },
    );

    it('exports every loaded item when the total is smaller', async () => {
        const { result } = setup({
            data: items(6),
            total: 2,
            allowToLoadMore: true,
        });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(lastPost().body.uris).toHaveLength(6);
    });

    it('does not toast the cap when the maximum cut the list', async () => {
        const { result } = setup({
            data: items(1200),
            total: 1200,
            allowToLoadMore: true,
            maxResources: 500,
        });
        await exportCsv(result);

        expect(lastPost().body.uris).toHaveLength(500);
        expect(toast).not.toHaveBeenCalled();
    });

    it('caps at 1000 and toasts resources_export_truncated', async () => {
        mockFetch.mockResolvedValueOnce({
            response: { items: items(1000), total: 2500 },
        });
        const { result } = setup({ total: 2500, allowToLoadMore: true });
        await exportCsv(result);

        expect(mockFetch.mock.calls[0][0].url).toContain('maxSize=1000');
        expect(lastPost().body.uris).toHaveLength(1000);
        expect(toast).toHaveBeenCalledWith(
            'resources_export_truncated {"max":1000}',
            { type: 'info' },
        );
    });

    it('does not toast the cap when the list was not cut', async () => {
        const { result } = setup({ total: 2500, allowToLoadMore: false });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(lastPost().body.uris).toHaveLength(10);
        expect(toast).not.toHaveBeenCalled();
    });

    it('does not post and toasts resources_export_nothing when the list is empty', async () => {
        mockFetch.mockResolvedValueOnce({ response: { items: [], total: 30 } });
        const { result } = setup({ total: 30, allowToLoadMore: true });
        await exportCsv(result);

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(toast).toHaveBeenCalledWith('resources_export_nothing', {
            type: 'info',
        });
    });

    it('sends no resourceUri for a dataset field', async () => {
        const { result } = setup({
            field: datasetField,
            resource: undefined,
        });
        await exportCsv(result);

        expect(lastPost().body.resourceUri).toBeUndefined();
    });

    it('toasts resources_export_error when the export answers an error', async () => {
        mockFetch.mockResolvedValueOnce({ error: new Error('boom') });
        const { result } = setup({});
        await exportCsv(result);

        expect(toast).toHaveBeenCalledWith('resources_export_error', {
            type: 'error',
        });
        expect(mockDownload).not.toHaveBeenCalled();
    });

    // e.g. a list of subresources: they are not exported
    it('toasts resources_export_nothing when the export answers 204', async () => {
        mockFetch.mockResolvedValueOnce({ response: null });
        const { result } = setup({});
        await exportCsv(result);

        expect(toast).toHaveBeenCalledWith('resources_export_nothing', {
            type: 'info',
        });
        expect(mockDownload).not.toHaveBeenCalled();
    });
    it('graph page with a facet applied refetches with the facets', async () => {
        mockPathname = '/graph/similar';
        mockState = makeState({
            match: 'cnrs',
            facet: {
                appliedFacets: {
                    type: [{ value: 'article', count: 3, id: 'id1' }],
                },
                invertedFacets: { publisher: true },
            },
        });
        mockFetch.mockResolvedValueOnce({
            response: { items: items(40), total: 40 },
        });
        const { result } = setup({
            field: datasetField,
            resource: { similar: graphRoutine },
            total: 40,
            allowToLoadMore: true,
        });
        await exportCsv(result);

        const [path, query] = mockFetch.mock.calls[0][0].url.split('?');
        expect(path).toBe(graphRoutine);
        expect(qs.parse(query)).toEqual({
            type: ['article'],
            invertedFacets: ['publisher'],
            match: 'cnrs',
            orderBy: 'value/asc',
            maxSize: '40',
        });
        expect(lastPost().body.uris).toHaveLength(40);
    });

    it('home page refetches a dataset field without the facets', async () => {
        mockPathname = '/';
        mockState = makeState({
            match: 'cnrs',
            facet: {
                appliedFacets: {
                    type: [{ value: 'article', count: 3, id: 'id1' }],
                },
                invertedFacets: {},
            },
        });
        mockFetch.mockResolvedValueOnce({
            response: { items: items(40), total: 40 },
        });
        const { result } = setup({
            field: datasetField,
            resource: { similar: graphRoutine },
            total: 40,
            allowToLoadMore: true,
        });
        await exportCsv(result);

        const query = qs.parse(mockFetch.mock.calls[0][0].url.split('?')[1]);
        expect(query).not.toHaveProperty('type');
        expect(query).not.toHaveProperty('match');
        expect(query.maxSize).toBe('40');
    });
});
