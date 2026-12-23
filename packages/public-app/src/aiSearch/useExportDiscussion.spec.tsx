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
import downloadFile from '@lodex/frontend-common/utils/downloadFile';
import { useExportDiscussion } from './useExportDiscussion';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/utils/downloadFile', () => jest.fn());
jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

const mockFetch = fetch as unknown as jest.Mock;
const mockDownloadFile = downloadFile as unknown as jest.Mock;

// jsdom's Blob has no text()
const readBlob = (blob: Blob) =>
    new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blob);
    });

// the text and the name of the nth file saved
const downloaded = async (n = 0) => {
    const [blob, fileName] = mockDownloadFile.mock.calls[n];
    return { text: await readBlob(blob), fileName, type: blob.type };
};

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

const testQueryClient = () =>
    new QueryClient({
        defaultOptions: { queries: { retry: false } },
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });

const renderExport = (
    history: History = createMemoryHistory(),
    queryClient = testQueryClient(),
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

        expect(mockDownloadFile).toHaveBeenCalledTimes(1);
        const { text, fileName, type } = await downloaded();
        expect(type).toBe('text/plain;charset=utf-8');
        expect(text).toContain('Thèses.fr');
        expect(text).toContain('Combien de thèses sur Saturne ?');
        expect(text).toContain('\nhttp://localhost/\n');
        expect(fileName).toMatch(/^Saturne-\d{4}-\d{2}-\d{2}\.txt$/);
    });

    it('uses the untitled label for an untitled discussion', async () => {
        const { result } = renderExport();

        await result.current(discussion(''));

        expect((await downloaded()).fileName).toMatch(
            /^ai_search_untitled_discussion-/,
        );
    });

    it('includes the site base in the links', async () => {
        const { result } = renderExport(
            createBrowserHistory({ basename: '/instance/theses' }),
        );

        await result.current(discussion('Saturne'));

        const { text } = await downloaded();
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
        expect(mockDownloadFile).not.toHaveBeenCalled();
    });

    it('asks the server, never the cached discussion', async () => {
        // another tab may have continued it since
        const queryClient = testQueryClient();
        queryClient.setQueryData(['ai-search', 'd1'], {
            discussionId: 'd1',
            messages: [messages[0]],
        });
        const { result } = renderExport(createMemoryHistory(), queryClient);

        await result.current(discussion('Saturne'));

        expect(mockFetch).toHaveBeenCalledTimes(1);
        expect((await downloaded()).text).toContain('Douze [1].');
    });

    it('is not cancelled when a question is sent in the discussion meanwhile', async () => {
        // sending a question cancels the loads of its discussion
        let answer: (value: unknown) => void = () => {};
        mockFetch.mockReturnValueOnce(
            new Promise((resolve) => {
                answer = resolve;
            }),
        );
        const queryClient = testQueryClient();
        const { result } = renderExport(createMemoryHistory(), queryClient);

        const exported = result.current(discussion('Saturne'));
        await queryClient.cancelQueries(['ai-search', 'd1']);
        answer({ response: { discussionId: 'd1', messages } });
        await exported;

        expect(toast).not.toHaveBeenCalled();
        expect((await downloaded()).text).toContain('Douze [1].');
    });

    it('says when the file cannot be saved', async () => {
        mockDownloadFile.mockImplementationOnce(() => {
            throw new Error('no object url');
        });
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
        expect(mockDownloadFile).not.toHaveBeenCalled();
    });
});
