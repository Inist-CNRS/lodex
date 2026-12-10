import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createBrowserHistory } from 'history';
import { Router } from 'react-router-dom';
import copy from 'copy-to-clipboard';
import type { AiSearchMessage } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchAnswer } from './AiSearchAnswer';

jest.mock('copy-to-clipboard', () => jest.fn());
const mockedCopy = copy as jest.MockedFunction<typeof copy>;

const documents = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/ccc', title: null },
];

const answerMessage = (id: string, content: string) =>
    ({
        id,
        role: 'assistant',
        status: 'done',
        createdAt: '2026-12-08T10:00:00.000Z',
        content,
        documents,
    }) as AiSearchMessage;

// the public site's router, with the base of an instance
const renderAnswers = (contents: string[], animate = false) =>
    render(
        <Router history={createBrowserHistory({ basename: '/instance/t1' })}>
            <TestI18N>
                {contents.map((content, index) => (
                    <AiSearchAnswer
                        key={index}
                        animate={animate}
                        message={answerMessage(`a${index}`, content)}
                    />
                ))}
            </TestI18N>
        </Router>,
    );

const renderAnswerOf = (content: string, animate = false) =>
    renderAnswers([content], animate);

// jsdom has no PointerEvent: a plain event carrying the pointer type
const firePointer = (
    element: Element,
    type: 'pointerover' | 'pointerout' | 'pointerdown',
    pointerType = 'mouse',
    relatedTarget: Element | null = null,
) => {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    Object.defineProperty(event, 'relatedTarget', { value: relatedTarget });
    fireEvent(element, event);
};
const hover = (element: Element) => firePointer(element, 'pointerover');
const leave = (element: Element, to: Element = document.body) =>
    firePointer(element, 'pointerout', 'mouse', to);

const chip = (name: string) => screen.getByRole('link', { name });
const wait = (ms: number) =>
    act(() => {
        jest.advanceTimersByTime(ms);
    });

describe('AiSearchAnswer citations', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('opens the panel of a single chip on hover, with its title and uri', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        hover(chip('Interruption volontaire de grossesse'));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByRole('link')).toHaveTextContent(
            'Interruption volontaire de grossesse',
        );
        expect(within(dialog).getByRole('link')).toHaveTextContent('uid:/aaa');
    });

    it('lists every resource of a group when hovering "+N"', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb] [uid:/ccc].');
        hover(screen.getByText('+2'));
        expect(
            within(screen.getByRole('dialog')).getAllByRole('link'),
        ).toHaveLength(3);
    });

    it('keeps the panel open when the mouse moves from the chip to the panel', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        hover(link);
        leave(link, screen.getByRole('dialog'));
        firePointer(screen.getByRole('dialog'), 'pointerover', 'mouse', link);
        wait(300);
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        leave(screen.getByRole('dialog'));
        wait(300);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('keeps the panel open when the mouse goes straight from the panel back to its chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        hover(link);
        const dialog = screen.getByRole('dialog');
        leave(link, dialog);
        firePointer(dialog, 'pointerover', 'mouse', link);
        // a browser fires every pointer event of a move before its mouse events
        leave(dialog, link);
        hover(link);
        fireEvent.mouseOut(dialog, { relatedTarget: link });
        wait(300);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('keeps the panel open when the mouse leaves while the focus is in it', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        const more = screen.getByText('+1');
        hover(more);
        fireEvent.keyDown(more, { key: 'Enter' });
        leave(more);
        wait(300);
        const dialog = screen.getByRole('dialog');
        expect(document.activeElement).toBe(
            within(dialog).getAllByRole('link')[0],
        );
    });

    it('tells whether the panel of "+N" is open', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        const more = screen.getByText('+1');
        expect(more).toHaveAttribute('aria-expanded', 'false');
        hover(more);
        expect(more).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the panel shortly after the mouse leaves the chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        hover(link);
        leave(link);
        wait(100);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        wait(200);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('switches to another group when hovering its chip', () => {
        renderAnswerOf('A [uid:/aaa]. B [uid:/bbb].');
        hover(chip('Interruption volontaire de grossesse'));
        hover(chip('Les anneaux de Saturne'));
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('opens the panel on Enter on "+N" and focuses its first link', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        const more = screen.getByText('+1');
        act(() => more.focus());
        fireEvent.keyDown(more, { key: 'Enter' });
        const dialog = screen.getByRole('dialog');
        expect(document.activeElement).toBe(
            within(dialog).getAllByRole('link')[0],
        );
    });

    it('opens the panel on a tap on "+N"', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        fireEvent.click(screen.getByText('+1'));
        expect(screen.getByRole('dialog')).toHaveTextContent(
            'Les anneaux de Saturne',
        );
    });

    it('closes on Escape and gives the focus back to the chip', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        fireEvent.keyDown(screen.getByText('+1'), { key: 'Enter' });
        const first = within(screen.getByRole('dialog')).getAllByRole(
            'link',
        )[0];
        fireEvent.keyDown(first, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(document.activeElement).toBe(
            chip('Interruption volontaire de grossesse'),
        );
    });

    it('opens the panel when tabbing onto a chip, closes when the focus leaves chip and panel', () => {
        renderAnswerOf('Texte [uid:/aaa]. Voir [ici](https://example.org).');
        const link = chip('Interruption volontaire de grossesse');
        act(() => link.focus());
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        // into the panel: still open
        const inPanel = within(screen.getByRole('dialog')).getByRole('link');
        act(() => inPanel.focus());
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        // past it: closed
        act(() => screen.getByRole('link', { name: 'ici' }).focus());
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('tells once the answer is typed', () => {
        const onTyped = jest.fn();
        render(
            <Router history={createBrowserHistory()}>
                <TestI18N>
                    <AiSearchAnswer
                        animate
                        onTyped={onTyped}
                        message={answerMessage('a0', 'One two [uid:/aaa].')}
                    />
                </TestI18N>
            </Router>,
        );
        wait(40);
        wait(40);
        expect(onTyped).not.toHaveBeenCalled();
        wait(40);
        expect(onTyped).toHaveBeenCalledTimes(1);
    });

    it('keeps the panel on the same group while the answer is typed', () => {
        const { container } = renderAnswerOf(
            'A [uid:/aaa] [uid:/bbb] then more words here',
            true,
        );
        // one word every 40 ms, one tick per act: "A ", then the two markers
        wait(40);
        wait(40);
        wait(40);
        hover(chip('Interruption volontaire de grossesse'));
        wait(40);
        wait(40);
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveTextContent('Les anneaux de Saturne');
        // the panel follows the chip now in the answer, not a replaced one
        const current = container.querySelector('a.ai-search-citation');
        expect(current).not.toBeNull();
        expect(current!.isConnected).toBe(true);
        expect(container).toHaveTextContent('then more');
    });

    it('closes the panel of an answer when the focus goes to the chip of the same index in another answer', () => {
        renderAnswers(['X [uid:/aaa].', 'Y [uid:/bbb].']);
        act(() => chip('Interruption volontaire de grossesse').focus());
        const inPanel = within(screen.getByRole('dialog')).getByRole('link');
        act(() => inPanel.focus());
        act(() => chip('Les anneaux de Saturne').focus());
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('closes the panel of an answer when the mouse goes to the chip of the same index in another answer', () => {
        renderAnswers(['X [uid:/aaa].', 'Y [uid:/bbb].']);
        const first = chip('Interruption volontaire de grossesse');
        const second = chip('Les anneaux de Saturne');
        hover(first);
        leave(first, second);
        hover(second);
        wait(300);
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('does not open the panel on the hover a touch screen emulates for a tap on a chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        firePointer(link, 'pointerover', 'touch');
        firePointer(link, 'pointerdown', 'touch');
        fireEvent.mouseOver(link);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('does not open the panel on the focus a tap gives a chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        firePointer(link, 'pointerdown', 'touch');
        act(() => link.focus());
        fireEvent.click(link);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('opens the panel on a touch tap on "+N"', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        const more = screen.getByText('+1');
        firePointer(more, 'pointerover', 'touch');
        firePointer(more, 'pointerdown', 'touch');
        fireEvent.mouseOver(more);
        fireEvent.click(more);
        expect(screen.getByRole('dialog')).toHaveTextContent(
            'Les anneaux de Saturne',
        );
    });

    it('links the chip and the panel to the resource, under the base of the site', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volontaire de grossesse');
        expect(link).toHaveAttribute('href', '/instance/t1/uid:/aaa');
        hover(link);
        expect(
            within(screen.getByRole('dialog')).getByRole('link'),
        ).toHaveAttribute('href', '/instance/t1/uid:/aaa');
    });

    it('gives "+N" the translated label, with the number of sources', () => {
        renderAnswerOf('[uid:/aaa] [uid:/bbb]');
        expect(
            screen.getByRole('button', {
                name: 'ai_search_show_cited_sources+{"smart_count":2}',
            }),
        ).toHaveTextContent('+1');
    });

    it('shows the uri of a chip without title, once, in the panel', () => {
        renderAnswerOf('Texte [uid:/ccc].');
        hover(chip('uid:/ccc'));
        expect(
            within(screen.getByRole('dialog')).getAllByText('uid:/ccc'),
        ).toHaveLength(1);
    });
});

describe('AiSearchAnswer copy', () => {
    const copyButton = () =>
        screen.getByRole('button', { name: 'ai_search_copy_answer' });
    // the feedback read by screen readers (the tooltip shows it too)
    const feedback = () => document.querySelector('span[aria-live]');
    const clickCopy = () => fireEvent.click(copyButton());

    beforeEach(() => {
        jest.useFakeTimers();
        mockedCopy.mockReset().mockReturnValue(true);
    });
    afterEach(() => jest.useRealTimers());

    it('shows no copy button while the answer is typed, one once it is', () => {
        renderAnswerOf('Un deux trois quatre.', true);
        expect(
            screen.queryByRole('button', { name: 'ai_search_copy_answer' }),
        ).not.toBeInTheDocument();
        // one word per tick, each scheduled once the previous one is shown
        wait(40);
        wait(40);
        wait(40);
        expect(
            screen.queryByRole('button', { name: 'ai_search_copy_answer' }),
        ).not.toBeInTheDocument();
        wait(40);
        expect(copyButton()).toBeInTheDocument();
    });

    it('copies the answer with absolute urls under the base of the instance', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        clickCopy();
        wait(100);
        expect(mockedCopy).toHaveBeenCalledWith(
            `Texte [1].\n\nai_search_copied_sources\n[1] Interruption volontaire de grossesse — ${window.location.origin}/instance/t1/uid:/aaa`,
            { message: 'ai_search_copy_prompt' },
        );
        expect(feedback()).toHaveTextContent('ai_search_answer_copied');
    });

    it('shows the feedback in the tooltip without a hover (a tap on a touch screen)', () => {
        const consoleError = jest.spyOn(console, 'error');
        renderAnswerOf('Texte.');
        clickCopy();
        expect(screen.getByRole('tooltip')).toHaveTextContent(
            'ai_search_answer_copied',
        );
        expect(consoleError).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });

    it('gives the copy fallback dialog a translated message', () => {
        renderAnswerOf('Texte.');
        clickCopy();
        expect(mockedCopy).toHaveBeenCalledWith('Texte.', {
            message: 'ai_search_copy_prompt',
        });
    });

    it('announces the feedback again on a second copy within 2 seconds', () => {
        renderAnswerOf('Texte.');
        clickCopy();
        wait(100);
        expect(feedback()).toHaveTextContent('ai_search_answer_copied');
        clickCopy();
        expect(feedback()).toHaveTextContent('');
        wait(100);
        expect(feedback()).toHaveTextContent('ai_search_answer_copied');
    });

    it('says the copy failed when the browser refuses it', () => {
        mockedCopy.mockReturnValue(false);
        renderAnswerOf('Texte.');
        clickCopy();
        wait(100);
        expect(feedback()).toHaveTextContent('ai_search_copy_failed');
    });

    it('goes back to the copy label after 2 seconds', () => {
        renderAnswerOf('Texte.');
        clickCopy();
        wait(1999);
        expect(feedback()).toHaveTextContent('ai_search_answer_copied');
        wait(1);
        expect(feedback()).toHaveTextContent('');
    });
});
