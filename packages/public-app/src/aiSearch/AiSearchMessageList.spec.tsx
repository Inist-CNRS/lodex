import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryHistory } from 'history';
import { Router } from 'react-router-dom';
import type { AiSearchMessage } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchMessageList } from './AiSearchMessageList';

const renderList = (
    messages: AiSearchMessage[],
    animateMessageId?: string,
    locale: 'en' | 'fr' = 'en',
    highlightedMessageId?: string,
) =>
    render(
        <Router history={createMemoryHistory()}>
            <TestI18N locale={locale}>
                <AiSearchMessageList
                    messages={messages}
                    animateMessageId={animateMessageId}
                    highlightedMessageId={highlightedMessageId}
                />
            </TestI18N>
        </Router>,
    );

const answer = (overrides: Partial<AiSearchMessage>): AiSearchMessage => ({
    id: 'a1',
    role: 'assistant',
    content: '',
    status: 'done',
    createdAt: '2026-12-03T12:35:05.000Z',
    ...overrides,
});

describe('AiSearchMessageList', () => {
    afterEach(() => jest.useRealTimers());

    it('shows three animated dots and ai_search_thinking for a pending answer', () => {
        renderList([answer({ status: 'pending' })]);
        const status = screen.getByRole('status');
        expect(status).toHaveAttribute('aria-live', 'polite');
        expect(status).toHaveTextContent('ai_search_thinking…');
        expect(status.querySelectorAll('.ai-search-dot')).toHaveLength(3);
    });

    it('shows history answers without animation', () => {
        renderList([
            answer({
                content: 'Saturne [uid:/bbb].',
                documents: [
                    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
                ],
            }),
        ]);
        expect(screen.getByText(/Saturne/)).toBeInTheDocument();
        expect(screen.getByText('Les anneaux de Satur…')).toBeInTheDocument();
    });

    it('types the answer of the animated message', () => {
        jest.useFakeTimers();
        renderList([answer({ content: 'one two three four' })], 'a1');
        expect(screen.queryByText(/one/)).not.toBeInTheDocument();
        // one word every 40 ms
        act(() => {
            jest.advanceTimersByTime(40);
        });
        act(() => {
            jest.advanceTimersByTime(40);
        });
        expect(screen.getByText('one two')).toBeInTheDocument();
        // screen readers wait for the whole answer
        expect(
            screen.getByText('one two').closest('[aria-live]'),
        ).toHaveAttribute('aria-busy', 'true');
        act(() => {
            jest.advanceTimersByTime(40);
        });
        act(() => {
            jest.advanceTimersByTime(40);
        });
        expect(screen.getByText('one two three four')).toBeInTheDocument();
        expect(
            screen.getByText('one two three four').closest('[aria-live]'),
        ).toHaveAttribute('aria-busy', 'false');
    });

    it('shows the user question with its time', () => {
        renderList([
            {
                id: 'u1',
                role: 'user',
                content: 'Hello there',
                createdAt: '2026-12-03T12:35:00.000Z',
            },
        ]);
        expect(screen.getByText('Hello there')).toBeInTheDocument();
    });

    it('shows the time in the language of the visitor', () => {
        const createdAt = '2026-12-03T12:35:00.000Z';
        const question: AiSearchMessage = {
            id: 'u1',
            role: 'user',
            content: 'Hello there',
            createdAt,
        };
        const timeIn = (locale: string) =>
            new Date(createdAt).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
            });

        const { unmount } = renderList([question], undefined, 'en');
        expect(screen.getByText(timeIn('en'))).toBeInTheDocument();
        unmount();

        renderList([question], undefined, 'fr');
        expect(screen.getByText(timeIn('fr'))).toBeInTheDocument();
    });

    it('shows the error message of a failed answer', () => {
        renderList([
            answer({ status: 'error', error: 'ai_search_answer_error' }),
        ]);
        expect(screen.getByText('ai_search_answer_error')).toBeInTheDocument();
    });

    const question = (id: string): AiSearchMessage => ({
        id,
        role: 'user',
        content: `Question ${id}`,
        createdAt: '2026-12-03T12:35:00.000Z',
    });

    it('marks each message with its id', () => {
        const { container } = renderList([
            question('m1'),
            answer({ id: 'm2', content: 'The answer' }),
            answer({ id: 'm3', status: 'pending' }),
            answer({
                id: 'm4',
                status: 'error',
                error: 'ai_search_answer_error',
            }),
        ]);
        ['m1', 'm2', 'm3', 'm4'].forEach((id) =>
            expect(
                container.querySelectorAll(`[data-message-id="${id}"]`),
            ).toHaveLength(1),
        );
    });

    it('highlights the message given', () => {
        const { container } = renderList(
            [question('m1'), answer({ id: 'm2', content: 'The answer' })],
            undefined,
            'en',
            'm2',
        );
        expect(
            container.querySelector('[data-message-id="m2"]'),
        ).toHaveAttribute('data-highlighted', 'true');
        expect(
            container.querySelector('[data-message-id="m1"]'),
        ).not.toHaveAttribute('data-highlighted');
    });

    it('shows the calls of a debug answer, without the services not called', () => {
        renderList([
            answer({
                status: 'error',
                debug: {
                    rag: {
                        request: { question: 'Saturne ?' },
                        response: { error: 'Bad Request', status: 400 },
                    },
                    embeddingFallback: { request: null, response: null },
                },
            }),
        ]);
        expect(screen.getByText('ai_search_debug_calls')).toBeInTheDocument();
        expect(screen.getByText('rag')).toBeInTheDocument();
        expect(screen.getByText('"Saturne ?"')).toBeInTheDocument();
        expect(screen.getByText('"Bad Request"')).toBeInTheDocument();
        expect(screen.queryByText('embeddingFallback')).not.toBeInTheDocument();
    });

    it('folds the nested values of a call until they are unfolded', async () => {
        renderList([
            answer({
                debug: {
                    rerank: {
                        request: { documents: [{ uri: 'uid:/a', title: 'A' }] },
                    },
                },
            }),
        ]);
        expect(screen.getByText('[1]')).toBeInTheDocument();
        expect(screen.queryByText('"uid:/a"')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('[1]'));
        // {2}: the document, once its list is unfolded
        fireEvent.click(await screen.findByText('{2}'));

        expect(await screen.findByText('"uid:/a"')).toBeInTheDocument();
    });
});
