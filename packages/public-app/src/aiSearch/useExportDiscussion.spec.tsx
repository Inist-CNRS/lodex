import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import {
    createBrowserHistory,
    createMemoryHistory,
    type History,
} from 'history';
import { Router } from 'react-router-dom';
import { Provider } from 'react-redux';
import { legacy_createStore as createStore } from 'redux';
import { toast } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { downloadText } from './downloadText';
import { useExportDiscussion } from './useExportDiscussion';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('./downloadText', () => ({ downloadText: jest.fn() }));
jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

const mockFetch = fetch as unknown as jest.Mock;
const mockDownloadText = downloadText as unknown as jest.Mock;

const messages = [
    {
        id: 'm1',
        role: 'user',
        content: 'Combien de thèses sur Saturne ?',
        createdAt: '2026-12-09T14:02:00.000Z',
    },
    {
        id: 'm2',
        role: 'assistant',
        content: 'Douze [uid:/aaa].',
        status: 'done',
        documents: [{ uri: 'uid:/aaa', title: 'Les anneaux de Saturne' }],
        createdAt: '2026-12-09T14:02:05.000Z',
    },
];

// the instance's dataset is titled "Thèses.fr"
const store = createStore(() => ({
    fields: {
        byName: {
            tTl: { name: 'tTl', scope: 'dataset', overview: 100, position: 0 },
        },
        list: ['tTl'],
    },
    characteristic: { characteristics: [{ tTl: 'Thèses.fr' }] },
}));

const renderExport = (
    history: History = createMemoryHistory(),
    queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    }),
) => {
    return renderHook(() => useExportDiscussion(), {
        wrapper: ({ children }: { children: ReactNode }) => (
            <Provider store={store}>
                <Router history={history}>
                    <TestI18N>
                        <QueryClientProvider client={queryClient}>
                            {children}
                        </QueryClientProvider>
                    </TestI18N>
                </Router>
            </Provider>
        ),
    });
};

const discussion = (title: string) => ({
    id: 'd1',
    title,
    createdAt: '2026-12-09T14:02:00.000Z',
});

describe('useExportDiscussion', () => {
    beforeEach(() => {
        mockFetch.mockImplementation(async (request: any) =>
            request.url === '/api/ai-search/d1'
                ? { response: { discussionId: 'd1', messages } }
                : {
                      error: Object.assign(new Error('Not found'), {
                          code: 404,
                      }),
                  },
        );
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('downloads the discussion fetched from the server', async () => {
        const { result } = renderExport();

        await result.current(discussion('Saturne'));

        expect(mockDownloadText).toHaveBeenCalledTimes(1);
        const [text, fileName] = mockDownloadText.mock.calls[0];
        expect(text).toContain('Thèses.fr');
        expect(text).toContain('Combien de thèses sur Saturne ?');
        expect(text).toContain('\nhttp://localhost/\n');
        expect(fileName).toMatch(/^Saturne-\d{4}-\d{2}-\d{2}\.txt$/);
    });

    it('uses the untitled label for an untitled discussion', async () => {
        const { result } = renderExport();

        await result.current(discussion(''));

        expect(mockDownloadText.mock.calls[0][1]).toMatch(
            /^ai_search_untitled_discussion-/,
        );
    });

    it('includes the site base in the links', async () => {
        const { result } = renderExport(
            createBrowserHistory({ basename: '/instance/theses' }),
        );

        await result.current(discussion('Saturne'));

        const [text] = mockDownloadText.mock.calls[0];
        expect(text).toContain('\nhttp://localhost/instance/theses/\n');
        expect(text).toContain(
            '[1] Les anneaux de Saturne — http://localhost/instance/theses/uid:/aaa',
        );
    });

    it('says when the discussion cannot be fetched, and downloads nothing', async () => {
        const { result } = renderExport();

        await result.current({ ...discussion('Saturne'), id: 'gone' });

        expect(toast).toHaveBeenCalledWith('ai_search_export_error', {
            type: 'error',
        });
        expect(mockDownloadText).not.toHaveBeenCalled();
    });

    it('fetches the discussion again even when it is cached', async () => {
        // another tab may have continued it since
        const queryClient = new QueryClient();
        queryClient.setQueryData(['ai-search', 'd1'], {
            discussionId: 'd1',
            messages: [messages[0]],
        });
        const { result } = renderExport(createMemoryHistory(), queryClient);

        await result.current(discussion('Saturne'));

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect(mockDownloadText.mock.calls[0][0]).toContain('Douze [1].');
    });

    it('says when the file cannot be saved', async () => {
        mockDownloadText.mockRejectedValueOnce(new Error('chunk load failed'));
        const { result } = renderExport();

        await result.current(discussion('Saturne'));

        expect(toast).toHaveBeenCalledWith('ai_search_export_error', {
            type: 'error',
        });
    });

    it('says when the text cannot be written, and downloads nothing', async () => {
        mockFetch.mockResolvedValue({
            response: {
                discussionId: 'd1',
                messages: [{ ...messages[0], createdAt: 'not a date' }],
            },
        });
        const { result } = renderExport();

        await result.current(discussion('Saturne'));

        expect(toast).toHaveBeenCalledWith('ai_search_export_error', {
            type: 'error',
        });
        expect(mockDownloadText).not.toHaveBeenCalled();
    });
});
