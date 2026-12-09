import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryHistory } from 'history';
import { Router } from 'react-router-dom';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { AiSearchPage } from './AiSearchPage';
import { getStorageKey } from './aiSearchStorage';

// @ts-expect-error TS7017
global.__DEBUG__ = false;

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());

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
}: {
    config?: object;
    get?: Handler;
    post?: Handler;
} = {}) => {
    mockFetch.mockImplementation(async (request: any) => {
        if (request.url === '/api/ai-search/config') {
            return { response: config };
        }
        if (request.method === 'POST') {
            return post(request);
        }
        return get(request);
    });
};

const calls = (method: string) =>
    mockFetch.mock.calls
        .map(([request]) => request)
        .filter(
            (request) =>
                request.method === method &&
                request.url !== '/api/ai-search/config',
        );

const renderPage = () => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
        // the refused questions are expected: keep the output readable
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });
    return render(
        <Router history={createMemoryHistory()}>
            <TestI18N>
                <QueryClientProvider client={queryClient}>
                    <AiSearchPage />
                </QueryClientProvider>
            </TestI18N>
        </Router>,
    );
};

describe('AiSearchPage', () => {
    afterEach(() => {
        jest.clearAllMocks();
        window.localStorage.clear();
    });

    it('shows the greeting and the input when there is no discussion', async () => {
        setupApi();
        renderPage();

        expect(await screen.findByText('ai_search_greeting')).toBeVisible();
        expect(
            screen.getByPlaceholderText('ai_search_placeholder'),
        ).toBeVisible();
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
            screen.getByPlaceholderText('ai_search_follow_up_placeholder'),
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

        expect(await screen.findByText('ai_search_greeting')).toBeVisible();
        await waitFor(() =>
            expect(window.localStorage.getItem(getStorageKey())).toBeNull(),
        );
    });

    it('shows the error message in the discussion when the question is refused', async () => {
        setupApi({ post: () => apiError(429, 'ai_search_too_many_questions') });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_placeholder',
        );
        await userEvent.type(input, 'too fast{enter}');

        expect(
            await screen.findByText('ai_search_too_many_questions'),
        ).toBeVisible();
        expect(input).toBeEnabled();
    });

    it('hides the how-it-works link when no documentation url is set', async () => {
        setupApi();
        renderPage();

        await screen.findByText('ai_search_greeting');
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

    it('starts a new discussion after the current one is full', async () => {
        window.localStorage.setItem(getStorageKey(), 'd1');
        const post = jest
            .fn()
            .mockImplementationOnce(() =>
                apiError(409, 'ai_search_discussion_full'),
            )
            .mockImplementationOnce(() => ({
                response: {
                    discussionId: 'd2',
                    messages: [
                        { ...userMessage, id: 'm3', content: 'Fresh start' },
                        { ...pendingMessage, id: 'm4' },
                    ],
                },
            }));
        setupApi({
            post,
            get: (request) =>
                request.url === '/api/ai-search/d1'
                    ? {
                          response: {
                              discussionId: 'd1',
                              messages: [userMessage, doneMessage],
                          },
                      }
                    : {
                          response: {
                              discussionId: 'd2',
                              messages: [
                                  {
                                      ...userMessage,
                                      id: 'm3',
                                      content: 'Fresh start',
                                  },
                                  { ...pendingMessage, id: 'm4' },
                              ],
                          },
                      },
        });
        renderPage();

        const input = await screen.findByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        await userEvent.type(input, 'One more{enter}');

        expect(
            await screen.findByText('ai_search_discussion_full'),
        ).toBeVisible();
        expect(window.localStorage.getItem(getStorageKey())).toBeNull();

        const nextInput = screen.getByPlaceholderText(
            'ai_search_follow_up_placeholder',
        );
        await userEvent.clear(nextInput);
        await userEvent.type(nextInput, 'Fresh start{enter}');

        await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
        expect(JSON.parse(calls('POST')[1].body)).not.toHaveProperty(
            'discussionId',
        );
        await waitFor(() =>
            expect(window.localStorage.getItem(getStorageKey())).toBe('d2'),
        );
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

        // the width of the screen, as the media queries see it
        const screenWidth = (width: number) => {
            window.matchMedia = jest.fn((query: string) => ({
                matches:
                    Number(/min-width: (\d+)px/.exec(query)?.[1] ?? 0) <= width,
            })) as any;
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

        it('closes the resources when the discussion is forgotten', async () => {
            mockHighlights();
            storedDiscussion(() => [userMessage, citingMessage], {
                post: () => apiError(409, 'ai_search_discussion_full'),
            });
            renderPage();
            await openResources();
            fireEvent.pointerEnter(screen.getAllByRole('listitem')[0]);
            await userEvent.type(
                screen.getByPlaceholderText('ai_search_follow_up_placeholder'),
                'One more{enter}',
            );
            expect(
                await screen.findByText('ai_search_discussion_full'),
            ).toBeVisible();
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
