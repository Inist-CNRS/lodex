import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { AiSearchMessage } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchAnswer } from './AiSearchAnswer';

const documents = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/ccc', title: null },
];

const renderAnswerOf = (content: string, animate = false) =>
    render(
        <TestI18N>
            <AiSearchAnswer
                animate={animate}
                message={
                    {
                        id: 'a1',
                        role: 'assistant',
                        status: 'done',
                        createdAt: '2026-12-08T10:00:00.000Z',
                        content,
                        documents,
                    } as AiSearchMessage
                }
            />
        </TestI18N>,
    );

const answerMessage = (id: string, content: string) =>
    ({
        id,
        role: 'assistant',
        status: 'done',
        createdAt: '2026-12-08T10:00:00.000Z',
        content,
        documents,
    }) as AiSearchMessage;

// jsdom has no PointerEvent: a plain event carrying the pointer type
const firePointer = (
    element: Element,
    type: 'pointerover' | 'pointerdown',
    pointerType: string,
) => {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    fireEvent(element, event);
};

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
        fireEvent.mouseOver(chip('Interruption volonta…'));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByRole('link')).toHaveTextContent(
            'Interruption volontaire de grossesse',
        );
        expect(within(dialog).getByRole('link')).toHaveTextContent('uid:/aaa');
    });

    it('lists every resource of a group when hovering "+N"', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb] [uid:/ccc].');
        fireEvent.mouseOver(screen.getByText('+2'));
        expect(
            within(screen.getByRole('dialog')).getAllByRole('link'),
        ).toHaveLength(3);
    });

    it('keeps the panel open when the mouse moves from the chip to the panel', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volonta…');
        fireEvent.mouseOver(link);
        fireEvent.mouseOut(link, { relatedTarget: document.body });
        fireEvent.mouseEnter(screen.getByRole('dialog'));
        wait(300);
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        fireEvent.mouseLeave(screen.getByRole('dialog'));
        wait(300);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('closes the panel shortly after the mouse leaves the chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volonta…');
        fireEvent.mouseOver(link);
        fireEvent.mouseOut(link, { relatedTarget: document.body });
        wait(100);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        wait(200);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('switches to another group when hovering its chip', () => {
        renderAnswerOf('A [uid:/aaa]. B [uid:/bbb].');
        fireEvent.mouseOver(chip('Interruption volonta…'));
        fireEvent.mouseOver(chip('Les anneaux de Satur…'));
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('opens the panel on Enter on "+N" and focuses its first link', () => {
        renderAnswerOf('Texte [uid:/aaa] [uid:/bbb].');
        const more = screen.getByRole('button', {
            name: 'ai_search_show_cited_sources',
        });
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
        expect(document.activeElement).toBe(chip('Interruption volonta…'));
    });

    it('opens the panel when tabbing onto a chip, closes when the focus leaves chip and panel', () => {
        renderAnswerOf('Texte [uid:/aaa]. Voir [ici](https://example.org).');
        const link = chip('Interruption volonta…');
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

    it('keeps the panel on the same group while the answer is typed', () => {
        const { container } = renderAnswerOf(
            'A [uid:/aaa] [uid:/bbb] then more words here',
            true,
        );
        // one word every 40 ms, one tick per act: "A ", then the two markers
        wait(40);
        wait(40);
        wait(40);
        fireEvent.mouseOver(chip('Interruption volonta…'));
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
        render(
            <TestI18N>
                <AiSearchAnswer
                    message={answerMessage('a1', 'X [uid:/aaa].')}
                />
                <AiSearchAnswer
                    message={answerMessage('a2', 'Y [uid:/bbb].')}
                />
            </TestI18N>,
        );
        act(() => chip('Interruption volonta…').focus());
        const inPanel = within(screen.getByRole('dialog')).getByRole('link');
        act(() => inPanel.focus());
        act(() => chip('Les anneaux de Satur…').focus());
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('closes the panel of an answer when the mouse goes to the chip of the same index in another answer', () => {
        render(
            <TestI18N>
                <AiSearchAnswer
                    message={answerMessage('a1', 'X [uid:/aaa].')}
                />
                <AiSearchAnswer
                    message={answerMessage('a2', 'Y [uid:/bbb].')}
                />
            </TestI18N>,
        );
        const first = chip('Interruption volonta…');
        const second = chip('Les anneaux de Satur…');
        fireEvent.mouseOver(first);
        fireEvent.mouseOut(first, { relatedTarget: second });
        fireEvent.mouseOver(second);
        wait(300);
        const dialogs = screen.getAllByRole('dialog');
        expect(dialogs).toHaveLength(1);
        expect(dialogs[0]).toHaveTextContent('Les anneaux de Saturne');
    });

    it('does not open the panel on the hover a touch screen emulates for a tap on a chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volonta…');
        firePointer(link, 'pointerover', 'touch');
        firePointer(link, 'pointerdown', 'touch');
        fireEvent.mouseOver(link);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('does not open the panel on the focus a tap gives a chip', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volonta…');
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

    it('opens the panel on hover again once a mouse is used', () => {
        renderAnswerOf('Texte [uid:/aaa].');
        const link = chip('Interruption volonta…');
        firePointer(link, 'pointerover', 'touch');
        firePointer(link, 'pointerover', 'mouse');
        fireEvent.mouseOver(link);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('gives "+N" the translated label', () => {
        renderAnswerOf('[uid:/aaa] [uid:/bbb]');
        expect(
            screen.getByRole('button', {
                name: 'ai_search_show_cited_sources',
            }),
        ).toHaveTextContent('+1');
    });

    it('shows the uri of a chip without title, once, in the panel', () => {
        renderAnswerOf('Texte [uid:/ccc].');
        fireEvent.mouseOver(chip('uid:/ccc'));
        expect(
            within(screen.getByRole('dialog')).getAllByText('uid:/ccc'),
        ).toHaveLength(1);
    });
});
