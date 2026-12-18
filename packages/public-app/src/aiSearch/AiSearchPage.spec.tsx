import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    act,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from 'history';
import { Router } from 'react-router-dom';
import { Provider } from 'react-redux';
import { legacy_createStore as createStore } from 'redux';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import fetch from '@lodex/frontend-common/fetch/fetch';
import downloadFile from '@lodex/frontend-common/utils/downloadFile';
import { AiSearchPage, HIGHLIGHT_DURATION_MS } from './AiSearchPage';
import { FOUND_HIGHLIGHT_NAME } from './foundHighlight';
import {
    getDiscussionsStorageKey,
    getStorageKey,
    getStoredDiscussions,
    storeDiscussions,
} from './aiSearchStorage';

// @ts-expect-error TS7017
global.__DEBUG__ = false;

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());
jest.mock('@lodex/frontend-common/utils/downloadFile', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

type Handler = (request: any) => any;

const apiError = (code: number, key?: string) => {
    const error: any = new Error(key);
    error.code = code;
    return { error };
};

const userMessage = {
    id: 'm1',
    role: 'user',
    content: 'Hello there',
    createdAt: '2026-12-03T12:35:00.000Z',
};
const doneMessage = {
    id: 'm2',
    role: 'assistant',
    content: 'The answer',
    status: 'done',
    createdAt: '2026-12-03T12:35:05.000Z',
};
const pendingMessage = {
    id: 'm2',
    role: 'assistant',
    content: '',
    status: 'pending',
    createdAt: '2026-12-03T12:35:05.000Z',
};

const setupApi = ({
    config = { enabled: true, documentationUrl: null, pollIntervalMs: 50 },
    get = () => apiError(404),
    post = () => apiError(500),
    del = () => ({ response: null }),
    search = () => apiError(500),
}: {
    config?: object;
    get?: Handler;
    post?: Handler;
    del?: Handler;
    search?: Handler;
} = {}) => {
    mockFetch.mockImplementation(async (request: any) => {
        if (request.url === '/api/ai-search/config') {
            return { response: config };
        }
        // the messages of the discussions, for their search
        if (request.url === '/api/ai-search/discussions') {
            return search(request);
        }
        if (request.method === 'POST') {
            return post(request);
        }
        if (request.method === 'DELETE') {
            return del(request);
        }
        return get(request);
    });
};

// the config of an instance with scope texts
const configWith = (description: object) => ({
    enabled: true,
    documentationUrl: null,
    pollIntervalMs: 50,
    description,
});

// the width of the screen, as the media queries see it
const screenWidth = (width: number) => {
    window.matchMedia = jest.fn((query: string) => ({
        // only the widths: any other query (reduced motion…) does not match
        matches:
            Number(/min-width: (\d+)px/.exec(query)?.[1] ?? Infinity) <= width,
        media: query,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
    })) as any;
};

// a GET answering each discussion with its own messages
const discussionsApi =
    (byId: Record<string, object[]>): Handler =>
    (request) => {
        const id = request.url.split('/').pop();
        return byId[id]
            ? { response: { discussionId: id, messages: byId[id] } }
            : apiError(404);
    };

const entry = (id: string, title: string, createdAt: string) => ({
    id,
    title,
    createdAt,
});

const calls = (method: string) =>
    mockFetch.mock.calls
        .map(([request]) => request)
        .filter(
            (request) =>
                request.method === method &&
                request.url !== '/api/ai-search/config',
        );

const renderPage = (locale: 'fr' | 'en' = 'en') => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
        // the refused questions are expected: keep the output readable
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });
    // the export reads the name of the instance from the store
    const store = createStore(() => ({
        fields: { byName: {}, list: [] },
        characteristic: { characteristics: [] },
    }));
    return render(
        <Provider store={store}>
            <Router history={createMemoryHistory()}>
                <TestI18N locale={locale}>
                    <QueryClientProvider client={queryClient}>
                        <AiSearchPage />
                    </QueryClientProvider>
                </TestI18N>
            </Router>
        </Provider>,
    );
};

describe('AiSearchPage', () => {
    afterEach(() => {
        jest.clearAllMocks();
        window.localStorage.clear();
    });

    it('shows the welcome without the discussions on the first visit', async () => {
        setupApi();
        renderPage();

        expect(
            await screen.findByText('ai_search_welcome_greeting'),
        ).toBeVisible();
        expect(screen.getByText('ai_search_greeting_hint')).toBeVisible();
        expect(
            screen.getByPlaceholderText('ai_search_placeholder'),
        ).toBeVisible();
        expect(
            screen.queryByRole('button', { name: 'ai_search_new_discussion' }),
        ).toBeNull();
    });

    it('shows the scope text of the instance under the welcome', async () => {
        setupApi({
            config: configWith({ en: 'About theses' }),
        });
        renderPage('en');

        expect(await screen.findByText('About theses')).toBeVisible();
        expect(screen.queryByText('ai_search_greeting_hint')).toBeNull();
    });

    it('falls back to the default sentence for a locale without a text', async () => {
        setupApi({
            config: configWith({ fr: 'Sur les thèses' }),
        });
        renderPage('en');

        expect(
            await screen.findByText('ai_search_greeting_hint'),
        ).toBeVisible();
        expect(screen.queryByText('Sur les thèses')).toBeNull();
    });

    it('sends the question on Enter and on the send button', async () => {
        const post = jest.fn(() =>
            Promise.resolve({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        );
        setupApi({ post });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'first{enter}');

        await waitFor(() => expect(calls('POST')).toHaveLength(1));
        expect(JSON.parse(calls('POST')[0].body)).toMatchObject({
            question: 'first',
        });
    });

    // the API answers an out-of-scope question in this language
    it('sends the language the site is shown in with the question', async () => {
        setupApi({
            post: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        });
        renderPage('fr');

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'Bonjour{enter}');

        await waitFor(() => expect(calls('POST')).toHaveLength(1));
        expect(JSON.parse(calls('POST')[0].body)).toMatchObject({
            question: 'Bonjour',
            locale: 'fr',
        });
    });

    it('sends the question on the send button', async () => {
        setupApi({
            post: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'second');
        await userEvent.click(
            screen.getByRole('button', { name: 'ai_search_send' }),
        );

        await waitFor(() => expect(calls('POST')).toHaveLength(1));
        expect(JSON.parse(calls('POST')[0].body)).toMatchObject({
            question: 'second',
        });
    });

    it('inserts a new line on Shift+Enter without sending', async () => {
        setupApi();
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'line one{shift>}{enter}{/shift}line two');

        expect(input).toHaveValue('line one\nline two');
        expect(calls('POST')).toHaveLength(0);
    });

    it('disables the input while the answer is pending', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        setupApi({
            get: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        expect(input).toBeDisabled();
        expect(
            screen.getByRole('button', { name: 'ai_search_send' }),
        ).toBeDisabled();
    });

    it('polls until the answer is done', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        let count = 0;
        setupApi({
            get: () => {
                count += 1;
                return {
                    response: {
                        discussionId: 'd1',
                        messages: [
                            userMessage,
                            count < 2 ? pendingMessage : doneMessage,
                        ],
                    },
                };
            },
        });
        renderPage();

        expect(await screen.findByText('The answer')).toBeVisible();
        expect(
            await screen.findByPlaceholderText(
                'ai_search_follow_up_placeholder',
            ),
        ).toBeEnabled();

        // polling stops once the answer is done (interval is 50 ms)
        const countAfterDone = calls('GET').length;
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(calls('GET')).toHaveLength(countAfterDone);
    });

    it('sends a follow-up question in the existing discussion without duplicating messages', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        const server: any[] = [userMessage, doneMessage];
        const newMessages = [
            { ...userMessage, id: 'm3', content: 'Follow up' },
            { ...pendingMessage, id: 'm4' },
        ];
        setupApi({
            get: () => ({
                response: { discussionId: 'd1', messages: [...server] },
            }),
            post: () => {
                // the refetch may see the new messages before the POST answer
                server.push(...newMessages);
                return {
                    response: { discussionId: 'd1', messages: newMessages },
                };
            },
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        await screen.findByText('The answer');
        await userEvent.type(input, 'Follow up{enter}');

        await waitFor(() => expect(calls('POST')).toHaveLength(1));
        expect(JSON.parse(calls('POST')[0].body)).toMatchObject({
            question: 'Follow up',
            discussionId: 'd1',
        });
        expect(await screen.findByText('Follow up')).toBeVisible();
        expect(screen.getByText('Hello there')).toBeVisible();
        expect(screen.getByText('The answer')).toBeVisible();
        // let the polling refetch the discussion, which holds the same messages
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(screen.getAllByText('Follow up')).toHaveLength(1);
        expect(screen.getAllByRole('status')).toHaveLength(1);
    });

    it('keeps showing the first pending answer when a second question is refused with 409', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        let answered = false;
        setupApi({
            get: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [
                        userMessage,
                        answered ? doneMessage : pendingMessage,
                    ],
                },
            }),
            post: () => apiError(409, 'ai_search_answer_pending'),
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        // pending: the input is disabled, so the 409 comes from another tab
        expect(input).toBeDisabled();
        expect(screen.getByRole('status')).toBeVisible();

        answered = true;
        expect(await screen.findByText('The answer')).toBeVisible();
        expect(
            await screen.findByPlaceholderText(
                'ai_search_follow_up_placeholder',
            ),
        ).toBeEnabled();
    });

    it('keeps the typed question in the input when the send fails', async () => {
        setupApi({ post: () => apiError(429, 'ai_search_too_many_questions') });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'keep me{enter}');

        await screen.findByText('ai_search_too_many_questions');
        expect(
            screen.getByPlaceholderText('ai_search_placeholder'),
        ).toHaveValue('keep me');
    });

    it('stores the discussion id and reloads the discussion on the next visit', async () => {
        setupApi({
            get: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
            post: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        });
        const first = renderPage();
        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'Hello there{enter}');
        await waitFor(() =>
            expect(window.localStorage.getItem(getStorageKey())).toBe('d1'),
        );
        first.unmount();

        setupApi({
            get: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, doneMessage],
                },
            }),
        });
        renderPage();

        expect(await screen.findByText('The answer')).toBeVisible();
        expect(screen.getByText('Hello there')).toBeVisible();
        expect(calls('GET')[0].url).toBe('/api/ai-search/d1');
    });

    it('forgets an unknown discussion id', async () => {
        window.localStorage.setItem(getStorageKey(), 'gone');
        setupApi({ get: () => apiError(404) });
        renderPage();

        expect(
            await screen.findByText('ai_search_welcome_greeting'),
        ).toBeVisible();
        await waitFor(() =>
            expect(window.localStorage.getItem(getStorageKey())).toBeNull(),
        );
    });

    it('shows the error under the welcome when the first question is refused', async () => {
        setupApi({ post: () => apiError(429, 'ai_search_too_many_questions') });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'too fast{enter}');

        expect(
            await screen.findByText('ai_search_too_many_questions'),
        ).toBeVisible();
        expect(screen.getByText('ai_search_welcome_greeting')).toBeVisible();
        expect(input).toBeEnabled();
        expect(input).toHaveValue('too fast');
    });

    it('hides the how-it-works link when no documentation url is set', async () => {
        setupApi();
        renderPage();

        await screen.findByText('ai_search_welcome_greeting');
        expect(screen.queryByText('ai_search_how_it_works')).toBeNull();
    });

    it('shows the how-it-works link when a documentation url is set', async () => {
        setupApi({
            config: {
                enabled: true,
                documentationUrl: 'https://example.org/doc',
                pollIntervalMs: 50,
            },
        });
        renderPage();

        const link = await screen.findByText('ai_search_how_it_works');
        expect(link.closest('a')).toHaveAttribute(
            'href',
            'https://example.org/doc',
        );
        expect(link.closest('a')).toHaveAttribute('target', '_blank');
        expect(link.closest('a')).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('shows a not available message when the AI search is disabled', async () => {
        setupApi({
            config: {
                enabled: false,
                documentationUrl: null,
                pollIntervalMs: 50,
            },
        });
        renderPage();

        expect(await screen.findByText('ai_search_disabled')).toBeVisible();
        expect(screen.queryByText('ai_search_greeting')).toBeNull();
    });

    it('sends the question only once on two Enter presses in a row', async () => {
        let resolvePost: (value: unknown) => void = () => {};
        const post = jest.fn(
            () =>
                new Promise((resolve) => {
                    resolvePost = resolve;
                }),
        );
        setupApi({
            post,
            get: () => ({
                response: {
                    discussionId: 'd1',
                    messages: [userMessage, pendingMessage],
                },
            }),
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'Hello there');
        fireEvent.keyDown(input, { key: 'Enter' });
        fireEvent.keyDown(input, { key: 'Enter' });

        await waitFor(() => expect(post).toHaveBeenCalled());
        resolvePost({
            response: {
                discussionId: 'd1',
                messages: [userMessage, pendingMessage],
            },
        });
        await screen.findByText('Hello there');
        expect(post).toHaveBeenCalledTimes(1);
    });

    it('keeps a full discussion and offers a new one when a question is refused', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        setupApi({
            post: () => apiError(409, 'ai_search_discussion_full'),
            get: discussionsApi({ d1: [userMessage, doneMessage] }),
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        await userEvent.type(input, 'One more{enter}');

        expect(
            await screen.findByText('ai_search_discussion_full_new'),
        ).toBeVisible();
        expect(
            screen.queryByPlaceholderText('ai_search_follow_up_placeholder'),
        ).toBeNull();
        expect(screen.getByText('The answer')).toBeVisible();
        expect(window.localStorage.getItem(getStorageKey())).toBe('d1');

        await userEvent.click(
            screen.getByRole('button', { name: 'ai_search_new_discussion' }),
        );

        expect(await screen.findByText('ai_search_greeting')).toBeVisible();
        expect(window.localStorage.getItem(getStorageKey())).toBeNull();
    });

    it('shows a discussion as full as soon as it is opened', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        setupApi({
            config: {
                enabled: true,
                documentationUrl: null,
                pollIntervalMs: 50,
                maxMessages: 3,
            },
            get: discussionsApi({ d1: [userMessage, doneMessage] }),
        });
        renderPage();

        expect(
            await screen.findByText('ai_search_discussion_full_new'),
        ).toBeVisible();
        expect(
            screen.queryByPlaceholderText('ai_search_follow_up_placeholder'),
        ).toBeNull();
    });

    describe('several discussions', () => {
        const d1 = entry('d1', 'Hello there', '2026-12-03T12:35:00.000Z');
        const d2Message = { ...userMessage, id: 'm3', content: 'Saturn?' };
        const d2Answer = { ...doneMessage, id: 'm4', content: 'Its rings' };

        beforeEach(() => screenWidth(1400));
        afterEach(() => {
            // @ts-expect-error jsdom has none
            delete window.matchMedia;
        });

        const row = (name: string) => screen.findByRole('button', { name });

        const rowTitles = () =>
            within(
                screen.getByRole('navigation', {
                    name: 'ai_search_discussions_nav',
                }),
            )
                .getAllByRole('listitem')
                .map((item) => item.textContent);

        it('reopens the last open discussion and lists it', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();

            expect(await screen.findByText('The answer')).toBeVisible();
            expect(await row('Hello there')).toHaveAttribute(
                'aria-current',
                'page',
            );
        });

        it('names the discussion stored before the list existed after its first question', async () => {
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();

            expect(await row('Hello there')).toBeVisible();
            expect(getStoredDiscussions()).toEqual([d1]);
        });

        it('starts a new discussion with a greeting and what to ask', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();
            await screen.findByText('The answer');

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );

            expect(await screen.findByText('ai_search_greeting')).toBeVisible();
            expect(screen.getByText('ai_search_greeting_hint')).toBeVisible();
            expect(screen.queryByText('ai_search_welcome_greeting')).toBeNull();
            expect(window.localStorage.getItem(getStorageKey())).toBeNull();
            expect(await row('Hello there')).not.toHaveAttribute(
                'aria-current',
            );
        });

        it('shows the scope text of the instance under a new discussion', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                config: configWith({ en: 'About theses' }),
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();
            await screen.findByText('The answer');

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );

            expect(await screen.findByText('ai_search_greeting')).toBeVisible();
            expect(screen.getByText('About theses')).toBeVisible();
            expect(window.localStorage.getItem(getStorageKey())).toBeNull();
            expect(await row('Hello there')).not.toHaveAttribute(
                'aria-current',
            );
        });

        it('lists a new discussion first, named after its question, and opens it', async () => {
            storeDiscussions([d1]);
            setupApi({
                get: discussionsApi({ d2: [d2Message, d2Answer] }),
                post: () => ({
                    response: {
                        discussionId: 'd2',
                        messages: [d2Message, { ...pendingMessage, id: 'm4' }],
                    },
                }),
            });
            renderPage();

            await userEvent.type(
                await screen.findByPlaceholderText('ai_search_placeholder'),
                'Saturn?{enter}',
            );

            expect(await screen.findByText('Its rings')).toBeVisible();
            expect(await row('Saturn?')).toHaveAttribute(
                'aria-current',
                'page',
            );
            expect(rowTitles()).toEqual(['Saturn?', 'Hello there']);
            expect(window.localStorage.getItem(getStorageKey())).toBe('d2');
        });

        it('opens a discussion of the list', async () => {
            storeDiscussions([
                d1,
                entry('d2', 'Saturn?', '2026-12-04T00:00:00.000Z'),
            ]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({
                    d1: [userMessage, doneMessage],
                    d2: [d2Message, d2Answer],
                }),
            });
            renderPage();
            await screen.findByText('The answer');

            await userEvent.click(await row('Saturn?'));

            expect(await screen.findByText('Its rings')).toBeVisible();
            expect(screen.queryByText('The answer')).toBeNull();
            expect(window.localStorage.getItem(getStorageKey())).toBe('d2');
        });

        it('stays on the discussion opened while a question was being sent', async () => {
            storeDiscussions([d1]);
            let answer: (value: unknown) => void = () => {};
            setupApi({
                get: discussionsApi({
                    d1: [userMessage, doneMessage],
                    d2: [d2Message, d2Answer],
                }),
                post: () =>
                    new Promise((resolve) => {
                        answer = resolve;
                    }),
            });
            renderPage();
            await userEvent.type(
                await screen.findByPlaceholderText('ai_search_placeholder'),
                'Saturn?{enter}',
            );
            await waitFor(() => expect(calls('POST')).toHaveLength(1));

            await userEvent.click(await row('Hello there'));
            expect(await screen.findByText('The answer')).toBeVisible();
            answer({
                response: {
                    discussionId: 'd2',
                    messages: [d2Message, { ...pendingMessage, id: 'm4' }],
                },
            });

            expect(await row('Saturn?')).not.toHaveAttribute('aria-current');
            expect(screen.getByText('The answer')).toBeVisible();
            expect(window.localStorage.getItem(getStorageKey())).toBe('d1');
        });

        it('keeps the discussions while the one opened loads', async () => {
            storeDiscussions([
                d1,
                entry('d2', 'Saturn?', '2026-12-04T00:00:00.000Z'),
            ]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            let loadD2: (value: unknown) => void = () => {};
            setupApi({
                get: (request) =>
                    request.url === '/api/ai-search/d2'
                        ? new Promise((resolve) => {
                              loadD2 = resolve;
                          })
                        : discussionsApi({ d1: [userMessage, doneMessage] })(
                              request,
                          ),
            });
            renderPage();
            await screen.findByText('The answer');

            const d2Row = await row('Saturn?');
            await userEvent.click(d2Row);

            expect(d2Row).toBeInTheDocument();
            expect(d2Row).toHaveFocus();
            loadD2({
                response: {
                    discussionId: 'd2',
                    messages: [d2Message, d2Answer],
                },
            });
            expect(await screen.findByText('Its rings')).toBeVisible();
        });

        it('stays on a new discussion started while a question was being sent', async () => {
            storeDiscussions([d1]);
            let answer: (value: unknown) => void = () => {};
            setupApi({
                get: discussionsApi({
                    d1: [userMessage, doneMessage],
                    d2: [d2Message, d2Answer],
                }),
                post: () =>
                    new Promise((resolve) => {
                        answer = resolve;
                    }),
            });
            renderPage();
            await userEvent.type(
                await screen.findByPlaceholderText('ai_search_placeholder'),
                'Saturn?{enter}',
            );
            await waitFor(() => expect(calls('POST')).toHaveLength(1));
            await userEvent.click(await row('Hello there'));
            await screen.findByText('The answer');
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );
            await screen.findByText('ai_search_greeting');

            answer({
                response: {
                    discussionId: 'd2',
                    messages: [d2Message, { ...pendingMessage, id: 'm4' }],
                },
            });

            expect(await row('Saturn?')).not.toHaveAttribute('aria-current');
            expect(screen.getByText('ai_search_greeting')).toBeVisible();
            expect(window.localStorage.getItem(getStorageKey())).toBeNull();
        });

        describe('from the empty screen to the discussion', () => {
            // the sends stay on their way until the test answers them
            const deferredPost = () => {
                const answers: ((value: unknown) => void)[] = [];
                return {
                    post: () =>
                        new Promise((resolve) => {
                            answers.push(resolve);
                        }),
                    answer: (value: unknown) => answers.shift()?.(value),
                };
            };
            const sent = {
                response: {
                    discussionId: 'd2',
                    messages: [
                        { ...userMessage, id: 'm3', content: 'Saturn?' },
                        { ...pendingMessage, id: 'm4' },
                    ],
                },
            };
            const sentDiscussion = { d2: sent.response.messages };
            const leaving = () => document.querySelector('[data-leaving]');
            const entering = () =>
                document
                    .querySelector('[data-entering]')
                    ?.getAttribute('data-entering');

            it('leaves the welcome while the first question is sent', async () => {
                const { post, answer } = deferredPost();
                setupApi({ post, get: discussionsApi(sentDiscussion) });
                renderPage();
                await userEvent.type(
                    await screen.findByPlaceholderText('ai_search_placeholder'),
                    'Saturn?{enter}',
                );
                await waitFor(() =>
                    expect(leaving()).toHaveAttribute('data-leaving', 'true'),
                );
                expect(leaving()).toContainElement(
                    screen.getByText('ai_search_welcome_greeting'),
                );

                await act(async () => answer(sent));

                expect(
                    await screen.findByPlaceholderText(
                        'ai_search_follow_up_placeholder',
                    ),
                ).toBeVisible();
                expect(leaving()).toBeNull();
                expect(entering()).toBe('discussion-and-nav');
            });

            it('enters only the discussion when the discussions are already listed', async () => {
                storeDiscussions([d1]);
                const { post, answer } = deferredPost();
                setupApi({ post, get: discussionsApi(sentDiscussion) });
                renderPage();
                await userEvent.type(
                    await screen.findByPlaceholderText('ai_search_placeholder'),
                    'Saturn?{enter}',
                );
                await waitFor(() =>
                    expect(leaving()).toContainElement(
                        screen.getByText('ai_search_greeting'),
                    ),
                );

                await act(async () => answer(sent));

                await waitFor(() => expect(entering()).toBe('discussion'));
            });

            it('comes back to the welcome when the first question fails', async () => {
                setupApi({
                    post: () => apiError(429, 'ai_search_too_many_questions'),
                });
                renderPage();
                await userEvent.type(
                    await screen.findByPlaceholderText('ai_search_placeholder'),
                    'Hello there{enter}',
                );

                expect(
                    await screen.findByText('ai_search_too_many_questions'),
                ).toBeVisible();
                expect(leaving()).toBeNull();
                expect(
                    screen.getByText('ai_search_welcome_greeting'),
                ).toBeVisible();
                expect(
                    screen.getByPlaceholderText('ai_search_placeholder'),
                ).toHaveValue('Hello there');
            });

            it('does not animate a discussion opened from the list', async () => {
                storeDiscussions([
                    d1,
                    entry('d2', 'Saturn?', '2026-12-04T00:00:00.000Z'),
                ]);
                window.localStorage.setItem(getStorageKey(), 'd1');
                setupApi({
                    get: discussionsApi({
                        d1: [userMessage, doneMessage],
                        d2: [d2Message, d2Answer],
                    }),
                });
                renderPage();
                await screen.findByText('The answer');

                await userEvent.click(await row('Saturn?'));

                expect(await screen.findByText('Its rings')).toBeVisible();
                expect(entering()).toBeUndefined();
            });
        });

        it('keeps the draft when the open discussion is chosen again', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();
            const input = await screen.findByPlaceholderText(
                'ai_search_follow_up_placeholder',
            );
            await userEvent.type(input, 'Half a question');

            await userEvent.click(await row('Hello there'));

            expect(
                screen.getByPlaceholderText('ai_search_follow_up_placeholder'),
            ).toHaveValue('Half a question');
        });

        it('clears the draft once a follow-up question is sent', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
                post: () => ({
                    response: {
                        discussionId: 'd1',
                        messages: [
                            { ...userMessage, id: 'm3', content: 'More?' },
                            { ...pendingMessage, id: 'm4' },
                        ],
                    },
                }),
            });
            renderPage();
            const input = await screen.findByPlaceholderText(
                'ai_search_follow_up_placeholder',
            );

            await userEvent.type(input, 'More?{enter}');

            await waitFor(() => expect(input).toHaveValue(''));
        });

        it('does not list again a discussion deleted while a question was being sent', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            let answer: (value: unknown) => void = () => {};
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
                post: () =>
                    new Promise((resolve) => {
                        answer = resolve;
                    }),
            });
            renderPage();
            await userEvent.type(
                await screen.findByPlaceholderText(
                    'ai_search_follow_up_placeholder',
                ),
                'More?{enter}',
            );
            await waitFor(() => expect(calls('POST')).toHaveLength(1));

            await deleteDiscussion('Hello there');
            await screen.findByText('ai_search_welcome_greeting');
            answer({
                response: {
                    discussionId: 'd1',
                    messages: [
                        { ...userMessage, id: 'm3', content: 'More?' },
                        { ...pendingMessage, id: 'm4' },
                    ],
                },
            });

            await waitFor(() => expect(calls('POST')).toHaveLength(1));
            await new Promise((resolve) => setTimeout(resolve, 50));
            expect(
                screen.queryByRole('button', { name: 'Hello there' }),
            ).toBeNull();
            expect(screen.queryByRole('button', { name: 'More?' })).toBeNull();
            expect(getStoredDiscussions()).toEqual([]);
        });

        it('starts over after a first question that failed', async () => {
            // listed but not open: the column offers a new discussion
            storeDiscussions([d1]);
            setupApi({
                post: () => apiError(429, 'ai_search_too_many_questions'),
            });
            renderPage();
            await userEvent.type(
                await screen.findByPlaceholderText('ai_search_placeholder'),
                'Saturn?{enter}',
            );
            expect(
                await screen.findByText('ai_search_too_many_questions'),
            ).toBeVisible();

            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );

            expect(await screen.findByText('ai_search_greeting')).toBeVisible();
            expect(
                screen.queryByText('ai_search_too_many_questions'),
            ).toBeNull();
        });

        it('opens the new discussion the API created for a deleted one', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({
                    d1: [userMessage, doneMessage],
                    d2: [d2Message, d2Answer],
                }),
                post: () => ({
                    response: {
                        discussionId: 'd2',
                        messages: [d2Message, { ...pendingMessage, id: 'm4' }],
                    },
                }),
            });
            renderPage();

            await userEvent.type(
                await screen.findByPlaceholderText(
                    'ai_search_follow_up_placeholder',
                ),
                'Saturn?{enter}',
            );

            expect(await screen.findByText('Its rings')).toBeVisible();
            expect(await row('Saturn?')).toHaveAttribute(
                'aria-current',
                'page',
            );
        });

        const deleteDiscussion = async (title: string) => {
            const item = (await row(title)).closest('li') as HTMLElement;
            await userEvent.click(
                within(item).getByRole('button', {
                    name: 'ai_search_discussion_actions',
                }),
            );
            await userEvent.click(
                screen.getByRole('menuitem', { name: 'delete' }),
            );
            await userEvent.click(
                within(screen.getByRole('dialog')).getByRole('button', {
                    name: 'delete',
                }),
            );
        };

        it('exports a discussion that is not the open one', async () => {
            storeDiscussions([
                d1,
                entry('d2', 'Saturn?', '2026-12-04T00:00:00.000Z'),
            ]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({
                    d1: [userMessage, doneMessage],
                    d2: [d2Message, d2Answer],
                }),
            });
            renderPage();
            await screen.findByText('The answer');

            const item = (await row('Saturn?')).closest('li') as HTMLElement;
            await userEvent.click(
                within(item).getByRole('button', {
                    name: 'ai_search_discussion_actions',
                }),
            );
            await userEvent.click(
                screen.getByRole('menuitem', {
                    name: 'ai_search_export_discussion',
                }),
            );

            await waitFor(() => expect(downloadFile).toHaveBeenCalledTimes(1));
            const [blob, fileName] = (downloadFile as unknown as jest.Mock).mock
                .calls[0];
            // jsdom's Blob has no text()
            const text = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.readAsText(blob);
            });
            expect(text).toContain('Its rings');
            expect(text).not.toContain('The answer');
            expect(fileName).toMatch(/^Saturn-/);
            expect(calls('GET').map(({ url }) => url)).toContain(
                '/api/ai-search/d2',
            );
        });

        it('shows the welcome again once the last discussion is deleted', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();
            await screen.findByText('The answer');

            await deleteDiscussion('Hello there');

            // the last one: the welcome of a first visit comes back
            expect(
                await screen.findByText('ai_search_welcome_greeting'),
            ).toBeVisible();
            expect(
                screen.queryByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            ).toBeNull();
            expect(calls('DELETE').map(({ url }) => url)).toEqual([
                '/api/ai-search/d1',
            ]);
            expect(
                screen.queryByRole('button', { name: 'Hello there' }),
            ).toBeNull();
            expect(getStoredDiscussions()).toEqual([]);
        });

        it('stops following a pending answer once its discussion is deleted', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, pendingMessage] }),
            });
            renderPage();
            await row('Hello there');

            await deleteDiscussion('Hello there');
            expect(
                await screen.findByText('ai_search_welcome_greeting'),
            ).toBeVisible();
            const gets = calls('GET').length;
            await new Promise((resolve) => setTimeout(resolve, 200));

            expect(calls('GET')).toHaveLength(gets);
            expect(screen.queryByRole('alert')).toBeNull();
        });

        it('starts a new discussion when another tab deletes the open one', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                get: discussionsApi({ d1: [userMessage, doneMessage] }),
            });
            renderPage();
            await screen.findByText('The answer');

            act(() => {
                window.dispatchEvent(
                    new StorageEvent('storage', {
                        key: getDiscussionsStorageKey(),
                        newValue: '[]',
                    }),
                );
            });

            expect(
                await screen.findByText('ai_search_welcome_greeting'),
            ).toBeVisible();
        });

        describe('a message found by the search', () => {
            const byId: Record<string, object[]> = {
                d1: [userMessage, doneMessage],
                d2: [d2Message, d2Answer],
            };
            // the elements scrolled into view, in order
            let scrolled: Element[] = [];
            // a POST of the search answering with these discussions
            const searchApi =
                (messagesById: Record<string, object[]>): Handler =>
                (request) => ({
                    response: {
                        discussions: JSON.parse(request.body).ids.map(
                            (id: string) => ({
                                discussionId: id,
                                messages: messagesById[id],
                            }),
                        ),
                    },
                });
            // asked in d1 from another tab, after this page loaded d1
            const otherTabMessage = {
                ...userMessage,
                id: 'm5',
                content: 'Pluto?',
            };

            beforeEach(() => {
                scrolled = [];
                Element.prototype.scrollIntoView = jest.fn(function (
                    this: Element,
                ) {
                    scrolled.push(this);
                });
                storeDiscussions([
                    d1,
                    entry('d2', 'Saturn?', '2026-12-04T00:00:00.000Z'),
                ]);
                window.localStorage.setItem(getStorageKey(), 'd1');
                setupApi({
                    get: discussionsApi(byId),
                    search: searchApi(byId),
                });
            });
            afterEach(() => {
                // @ts-expect-error jsdom has none
                delete Element.prototype.scrollIntoView;
            });

            const message = (id: string) =>
                document.querySelector(`[data-message-id="${id}"]`);

            const searchAndChoose = async (query: string) => {
                await userEvent.click(
                    screen.getByRole('button', {
                        name: 'ai_search_search',
                    }),
                );
                const dialog = screen.getByRole('dialog', {
                    name: 'ai_search_search_discussions',
                });
                await userEvent.type(
                    within(dialog).getByRole('textbox', {
                        name: 'ai_search_search_placeholder',
                    }),
                    query,
                );
                const [result] = await within(dialog).findAllByRole('button');
                await userEvent.click(result);
            };

            it('opens the discussion found by the search at its message', async () => {
                renderPage();
                await screen.findByText('The answer');

                await searchAndChoose('rings');

                expect(await screen.findByText('Its rings')).toBeVisible();
                expect(await row('Saturn?')).toHaveAttribute(
                    'aria-current',
                    'page',
                );
                await waitFor(() =>
                    expect(message('m4')).toHaveAttribute(
                        'data-highlighted',
                        'true',
                    ),
                );
                // the word found, not the top of a long answer
                const target = scrolled[scrolled.length - 1];
                expect(message('m4')).toContainElement(target as HTMLElement);
                expect(target).not.toBe(message('m4'));
                expect(target).toHaveTextContent(/rings/i);
                expect(
                    Element.prototype.scrollIntoView,
                ).toHaveBeenLastCalledWith(
                    expect.objectContaining({ block: 'center' }),
                );
            });

            it('highlights the words searched in the message', async () => {
                const registry = new Map<string, { ranges: Range[] }>();
                (globalThis as any).Highlight = class {
                    ranges: Range[];
                    constructor(...ranges: Range[]) {
                        this.ranges = ranges;
                    }
                };
                const css = (globalThis as any).CSS;
                (globalThis as any).CSS = { ...css, highlights: registry };
                try {
                    renderPage();
                    await screen.findByText('The answer');

                    await searchAndChoose('rings');

                    await waitFor(() =>
                        expect(
                            registry
                                .get(FOUND_HIGHLIGHT_NAME)
                                ?.ranges.map(String),
                        ).toEqual(['rings']),
                    );
                } finally {
                    delete (globalThis as any).Highlight;
                    (globalThis as any).CSS = css;
                }
            });

            it(
                'removes the highlight after a few seconds',
                async () => {
                    renderPage();
                    await screen.findByText('The answer');

                    await searchAndChoose('rings');
                    await waitFor(() =>
                        expect(message('m4')).toHaveAttribute(
                            'data-highlighted',
                            'true',
                        ),
                    );

                    await waitFor(
                        () =>
                            expect(message('m4')).not.toHaveAttribute(
                                'data-highlighted',
                            ),
                        { timeout: HIGHLIGHT_DURATION_MS + 1000 },
                    );
                },
                HIGHLIGHT_DURATION_MS + 5000,
            );

            it('scrolls to a message of the discussion already open', async () => {
                renderPage();
                await screen.findByText('The answer');
                const gets = calls('GET').length;

                await searchAndChoose('answer');

                await waitFor(() =>
                    expect(message('m2')).toHaveAttribute(
                        'data-highlighted',
                        'true',
                    ),
                );
                expect(message('m2')).toContainElement(
                    scrolled[scrolled.length - 1] as HTMLElement,
                );
                expect(
                    Element.prototype.scrollIntoView,
                ).toHaveBeenLastCalledWith(
                    expect.objectContaining({ block: 'center' }),
                );
                expect(calls('GET')).toHaveLength(gets);
            });

            it('reloads the discussion already open for a message it does not show yet', async () => {
                renderPage();
                await screen.findByText('The answer');
                const later = {
                    ...byId,
                    d1: [userMessage, doneMessage, otherTabMessage],
                };
                setupApi({
                    get: discussionsApi(later),
                    search: searchApi(later),
                });

                await searchAndChoose('pluto');

                await waitFor(() =>
                    expect(message('m5')).toHaveAttribute(
                        'data-highlighted',
                        'true',
                    ),
                );
                expect(message('m5')).toContainElement(
                    scrolled[scrolled.length - 1] as HTMLElement,
                );
            });

            it('gives up a message its discussion does not have, without jumping to it later', async () => {
                renderPage();
                await screen.findByText('The answer');
                // the search knows m5, the discussion reloaded does not
                setupApi({
                    get: discussionsApi(byId),
                    search: searchApi({
                        ...byId,
                        d1: [userMessage, doneMessage, otherTabMessage],
                    }),
                });
                const gets = calls('GET').length;
                await searchAndChoose('pluto');
                await waitFor(() =>
                    expect(calls('GET').length).toBeGreaterThan(gets),
                );

                // m5 shows up later, with the answer to a new question
                const question = { ...userMessage, id: 'm6', content: 'More?' };
                const answer = { ...doneMessage, id: 'm7', content: 'More.' };
                setupApi({
                    get: discussionsApi({
                        ...byId,
                        d1: [
                            userMessage,
                            doneMessage,
                            otherTabMessage,
                            question,
                            answer,
                        ],
                    }),
                    post: () => ({
                        response: {
                            discussionId: 'd1',
                            messages: [
                                question,
                                { ...pendingMessage, id: 'm7' },
                            ],
                        },
                    }),
                });
                await userEvent.type(
                    screen.getByPlaceholderText(
                        'ai_search_follow_up_placeholder',
                    ),
                    'More?{Enter}',
                );

                expect(await screen.findByText('More.')).toBeVisible();
                expect(message('m5')).toBeInTheDocument();
                expect(message('m5')).not.toHaveAttribute('data-highlighted');
                expect(scrolled).not.toContain(message('m5'));
            });
        });

        it('forgets a discussion of the list that does not exist anymore', async () => {
            storeDiscussions([d1]);
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({ get: () => apiError(404) });
            renderPage();

            expect(
                await screen.findByText('ai_search_welcome_greeting'),
            ).toBeVisible();
            await waitFor(() => expect(getStoredDiscussions()).toEqual([]));
        });
    });

    describe('cited resources', () => {
        const documents = [
            { uri: 'uid:/aaa', title: 'Ressource A' },
            { uri: 'uid:/bbb', title: 'Ressource B' },
            { uri: 'uid:/ccc', title: 'Ressource C' },
        ];
        const citingMessage = {
            ...doneMessage,
            content: 'B [uid:/bbb]. A [uid:/aaa].',
            documents,
        };
        const g = globalThis as any;

        const storedDiscussion = (
            messages: () => object[],
            api: { post?: Handler } = {},
        ) => {
            window.localStorage.setItem(getStorageKey(), 'd1');
            setupApi({
                ...api,
                get: () => ({
                    response: { discussionId: 'd1', messages: messages() },
                }),
            });
        };

        const resourcesButton = () =>
            screen.findByRole('button', {
                name: 'ai_search_see_all_resources',
            });

        const openResources = async () =>
            userEvent.click(await resourcesButton());

        const panelRegion = () =>
            screen.queryByRole('region', { name: 'ai_search_cited_sources' });

        const listedTitles = () =>
            within(panelRegion()!)
                .getAllByRole('listitem')
                .map((row) => row.textContent);

        afterEach(() => {
            delete g.CSS;
            delete g.Highlight;
            // @ts-expect-error jsdom has none
            delete window.matchMedia;
            // @ts-expect-error jsdom has none
            delete Element.prototype.scrollIntoView;
        });

        it('offers the resources only once a resource is cited', async () => {
            storedDiscussion(() => [userMessage, doneMessage]);
            const { unmount } = renderPage();
            expect(await screen.findByText('The answer')).toBeVisible();
            expect(
                screen.queryByRole('button', {
                    name: 'ai_search_see_all_resources',
                }),
            ).toBeNull();
            unmount();

            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            expect(await resourcesButton()).toBeVisible();
        });

        it('opens the cited resources in reading order', async () => {
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            const titles = listedTitles();
            expect(titles).toHaveLength(2);
            expect(titles[0]).toContain('Ressource B');
            expect(titles[1]).toContain('Ressource A');
        });

        it('updates the resources when a new answer arrives', async () => {
            let answered = false;
            storedDiscussion(() => [
                userMessage,
                citingMessage,
                { ...userMessage, id: 'm3' },
                answered
                    ? { ...citingMessage, id: 'm4', content: 'C [uid:/ccc].' }
                    : { ...pendingMessage, id: 'm4' },
            ]);
            renderPage();
            await openResources();
            expect(listedTitles()).toHaveLength(2);
            answered = true;
            await waitFor(() => expect(listedTitles()).toHaveLength(3));
            expect(listedTitles()[2]).toContain('Ressource C');
        });

        it('lists the resources of an answer once it is typed', async () => {
            let answered = false;
            // typed one word every 40 ms: about 2 s
            const words = Array.from({ length: 50 }, (_, i) => `mot${i}`);
            storedDiscussion(() => [
                userMessage,
                citingMessage,
                { ...userMessage, id: 'm3' },
                answered
                    ? {
                          ...citingMessage,
                          id: 'm4',
                          content: `C [uid:/ccc]. ${words.join(' ')}`,
                      }
                    : { ...pendingMessage, id: 'm4' },
            ]);
            renderPage();
            const button = await resourcesButton();
            expect(button).toHaveTextContent('2');
            answered = true;
            await screen.findByText(/mot3/);
            // being typed: not counted yet, its chip may not be there
            expect(button).toHaveTextContent('2');
            expect(screen.queryByText(/mot49/)).toBeNull();
            await waitFor(() => expect(button).toHaveTextContent('3'), {
                timeout: 5000,
            });
            expect(screen.getByText(/mot49/)).toBeVisible();
        });

        const mockHighlights = () => {
            g.CSS = { highlights: new Map() };
            g.Highlight = class {
                constructor(...ranges: Range[]) {
                    Object.assign(this, { ranges });
                }
            };
        };

        const showInDiscussion = (title: string) =>
            userEvent.click(
                within(
                    screen
                        .getAllByRole('listitem')
                        .find((row) => row.textContent?.includes(title))!,
                ).getByRole('button', {
                    name: 'ai_search_show_in_discussion',
                }),
            );

        it('closes the resources when a new discussion starts', async () => {
            mockHighlights();
            storedDiscussion(() => [userMessage, citingMessage], {
                post: () => apiError(409, 'ai_search_discussion_full'),
            });
            renderPage();
            await openResources();
            fireEvent.pointerEnter(
                within(panelRegion()!).getAllByRole('listitem')[0],
            );
            await userEvent.type(
                screen.getByPlaceholderText('ai_search_follow_up_placeholder'),
                'One more{enter}',
            );
            await userEvent.click(
                await screen.findByRole('button', {
                    name: 'ai_search_new_discussion',
                }),
            );
            await waitFor(() => expect(panelRegion()).toBeNull());
            expect(g.CSS.highlights.has('ai-search-cited')).toBe(false);
        });

        it('closes the resources to show a citation on a narrow screen', async () => {
            mockHighlights();
            screenWidth(400);
            Element.prototype.scrollIntoView = jest.fn();
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            await showInDiscussion('Ressource A');
            expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
            await waitFor(() => expect(panelRegion()).toBeNull());
            // the citation shown stays highlighted
            expect(g.CSS.highlights.has('ai-search-cited')).toBe(true);
        });

        it('keeps the resources open to show a citation on a wide screen', async () => {
            screenWidth(1400);
            Element.prototype.scrollIntoView = jest.fn();
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            await showInDiscussion('Ressource A');
            expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
            expect(panelRegion()).toBeVisible();
        });

        it('keeps the citation shown highlighted when the mouse leaves its row', async () => {
            mockHighlights();
            screenWidth(1400);
            Element.prototype.scrollIntoView = jest.fn();
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            const row = screen
                .getAllByRole('listitem')
                .find((item) => item.textContent?.includes('Ressource A'))!;
            fireEvent.pointerEnter(row);
            await showInDiscussion('Ressource A');
            fireEvent.pointerLeave(row);
            await waitFor(() =>
                expect(g.CSS.highlights.has('ai-search-cited')).toBe(true),
            );
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_close_resources',
                }),
            );
            expect(g.CSS.highlights.has('ai-search-cited')).toBe(false);
        });

        it('closes the resources from their button too', async () => {
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            const button = await resourcesButton();
            await userEvent.click(button);
            expect(panelRegion()).toBeVisible();
            await userEvent.click(button);
            expect(button).toHaveAttribute('aria-expanded', 'false');
            await waitFor(() => expect(panelRegion()).toBeNull());
        });

        it('keeps the panel out of the discussion column', async () => {
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            // the column spaces its children: the panel would add a gap
            let column = screen.getByText('Hello there').parentElement!;
            while (
                !column.contains(
                    screen.getByPlaceholderText(
                        'ai_search_follow_up_placeholder',
                    ),
                )
            ) {
                column = column.parentElement!;
            }
            expect(column).not.toContainElement(panelRegion());
        });

        it('offers the resources next to the input, with their number', async () => {
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            const button = await resourcesButton();
            expect(button.parentElement).toContainElement(
                screen.getByPlaceholderText('ai_search_follow_up_placeholder'),
            );
            expect(button).toHaveTextContent('2');
        });

        it('moves the focus into the resources and back to their button', async () => {
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            const button = await resourcesButton();
            expect(button).toHaveAttribute('aria-expanded', 'false');
            await userEvent.click(button);
            expect(button).toHaveAttribute('aria-expanded', 'true');
            const close = screen.getByRole('button', {
                name: 'ai_search_close_resources',
            });
            expect(panelRegion()).toContainElement(close);
            await waitFor(() => expect(close).toHaveFocus());
            await userEvent.click(close);
            await waitFor(() => expect(button).toHaveFocus());
        });

        it('clears the highlight when the panel closes', async () => {
            mockHighlights();
            storedDiscussion(() => [userMessage, citingMessage]);
            renderPage();
            await openResources();
            fireEvent.pointerEnter(screen.getAllByRole('listitem')[1]);
            await waitFor(() =>
                expect(g.CSS.highlights.has('ai-search-cited')).toBe(true),
            );
            await userEvent.click(
                screen.getByRole('button', {
                    name: 'ai_search_close_resources',
                }),
            );
            expect(g.CSS.highlights.has('ai-search-cited')).toBe(false);
        });
    });
});
