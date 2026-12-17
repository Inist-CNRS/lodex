import { act, fireEvent, renderHook, waitFor } from '@testing-library/react';
import { renderAnswer } from './renderAnswer';
import { HIGHLIGHT_NAME, useCitationHighlight } from './useCitationHighlight';

const documents = [
    { uri: 'uid:/aaa', title: 'A' },
    { uri: 'uid:/bbb', title: 'B' },
];

class FakeHighlight {
    ranges: Range[];
    constructor(...ranges: Range[]) {
        this.ranges = ranges;
    }
}

const g = globalThis as any;

const discussion = () => {
    const container = document.createElement('div');
    container.innerHTML = [
        'One [uid:/aaa]. Two [uid:/bbb, uid:/aaa].',
        'Three [uid:/aaa].',
    ]
        .map((content) => renderAnswer(content, documents).html)
        .join('');
    document.body.appendChild(container);
    return container;
};

const highlighted = (): Range[] =>
    g.CSS.highlights.get(HIGHLIGHT_NAME)?.ranges ?? [];

describe('useCitationHighlight', () => {
    let scrollIntoView: jest.Mock;

    beforeEach(() => {
        g.CSS = { highlights: new Map() };
        g.Highlight = FakeHighlight;
        scrollIntoView = jest.fn();
        Element.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
        delete g.CSS;
        delete g.Highlight;
        // @ts-expect-error jsdom has none
        delete Element.prototype.scrollIntoView;
        document.body.innerHTML = '';
    });

    it('highlights the sentences citing a resource', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.highlight('uid:/aaa'));
        expect(highlighted()).toHaveLength(3);
        // cited behind the "+N" of a chip named after another resource
        expect(highlighted()[1].toString()).toContain('Two');
    });

    it('clears the highlight', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.highlight('uid:/aaa'));
        act(() => result.current.highlight(null));
        expect(g.CSS.highlights.has(HIGHLIGHT_NAME)).toBe(false);
    });

    it('re-applies the highlight when the discussion changes', async () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.highlight('uid:/bbb'));
        expect(highlighted()).toHaveLength(1);
        container.insertAdjacentHTML(
            'beforeend',
            renderAnswer('Four [uid:/bbb].', documents).html,
        );
        await waitFor(() => expect(highlighted()).toHaveLength(2));
    });

    it('clears the highlight on unmount', () => {
        const container = discussion();
        const { result, unmount } = renderHook(() =>
            useCitationHighlight(container),
        );
        act(() => result.current.highlight('uid:/aaa'));
        unmount();
        expect(g.CSS.highlights.has(HIGHLIGHT_NAME)).toBe(false);
    });

    it('scrolls through the chips of a resource, then wraps around', () => {
        const container = discussion();
        const chips = [...container.querySelectorAll('.ai-search-citation')];
        const { result } = renderHook(() => useCitationHighlight(container));
        [1, 2, 3, 4].forEach(() =>
            act(() => result.current.showNext('uid:/aaa')),
        );
        expect(scrollIntoView.mock.contexts).toEqual([
            chips[0],
            chips[1],
            chips[2],
            chips[0],
        ]);
        expect(scrollIntoView).toHaveBeenCalledWith({
            block: 'center',
            behavior: 'smooth',
        });
        expect(highlighted()).toHaveLength(3);
    });

    it('keeps the citation shown highlighted once the preview ends', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.showNext('uid:/aaa'));
        act(() => result.current.highlight('uid:/bbb'));
        expect(highlighted()).toHaveLength(1);
        act(() => result.current.highlight(null));
        expect(highlighted()).toHaveLength(3);
        act(() => result.current.clear());
        expect(g.CSS.highlights.has(HIGHLIGHT_NAME)).toBe(false);
    });

    it('forgets the citation shown on the next click in the discussion', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.showNext('uid:/aaa'));
        expect(highlighted()).toHaveLength(3);
        act(() => {
            fireEvent.pointerDown(container.querySelector('p')!);
        });
        expect(g.CSS.highlights.has(HIGHLIGHT_NAME)).toBe(false);
    });

    it('keeps a preview on a click in the discussion', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.highlight('uid:/bbb'));
        act(() => {
            fireEvent.pointerDown(container);
        });
        expect(highlighted()).toHaveLength(1);
    });

    it('does nothing without the highlight API but still scrolls', () => {
        delete g.CSS;
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        expect(() =>
            act(() => result.current.highlight('uid:/aaa')),
        ).not.toThrow();
        act(() => result.current.showNext('uid:/aaa'));
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it('starts again at the first chip once the discussion changed', () => {
        const container = discussion();
        const { result } = renderHook(() => useCitationHighlight(container));
        act(() => result.current.showNext('uid:/aaa'));
        act(() => result.current.showNext('uid:/aaa'));
        container.innerHTML = renderAnswer(
            'New [uid:/aaa]. Again [uid:/aaa]. Once more [uid:/aaa].',
            documents,
        ).html;
        act(() => result.current.showNext('uid:/aaa'));
        expect(scrollIntoView.mock.contexts[2]).toBe(
            container.querySelector('.ai-search-citation'),
        );
    });
});
