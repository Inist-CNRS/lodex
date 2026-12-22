import { act, renderHook } from '@testing-library/react';
import {
    JUMP_MAX_DURATION_MS,
    useFollowDiscussion,
} from './useFollowDiscussion';

describe('useFollowDiscussion', () => {
    const setup = (messageCount: number) => {
        const end = document.createElement('div');
        end.scrollIntoView = jest.fn();
        const hook = renderHook(
            ({ count }) => {
                const refs = useFollowDiscussion(count);
                refs.endRef.current = end;
                return refs;
            },
            { initialProps: { count: messageCount } },
        );
        return { end, hook };
    };

    it('does not scroll an empty discussion', () => {
        const { end } = setup(0);
        expect(end.scrollIntoView).not.toHaveBeenCalled();
    });

    it('scrolls to the end when a message is added', () => {
        const { end, hook } = setup(2);
        jest.mocked(end.scrollIntoView).mockClear();

        hook.rerender({ count: 4 });

        expect(end.scrollIntoView).toHaveBeenCalledWith({
            block: 'end',
            behavior: 'smooth',
        });
    });

    describe('while the discussion grows', () => {
        let resize: () => void = () => {};
        const g = global as { ResizeObserver?: unknown };

        beforeEach(() => {
            g.ResizeObserver = class {
                constructor(callback: () => void) {
                    resize = callback;
                }
                observe() {}
                disconnect() {}
            };
        });
        afterEach(() => {
            delete g.ResizeObserver;
        });

        const setupWithList = () => {
            const { end, hook } = setup(2);
            act(() =>
                hook.result.current.listRef(document.createElement('div')),
            );
            jest.mocked(end.scrollIntoView).mockClear();
            return { end, hook };
        };

        it('follows the end of the discussion', () => {
            const { end } = setupWithList();

            resize();

            expect(end.scrollIntoView).toHaveBeenCalledWith({
                block: 'end',
                behavior: 'auto',
            });
        });

        it('stops following the end after unfollow', () => {
            const { end, hook } = setupWithList();

            act(() => hook.result.current.unfollow());
            resize();

            expect(end.scrollIntoView).not.toHaveBeenCalled();
        });

        // where the end of the discussion is, as the scroll listener sees it
        const endInView = (end: HTMLElement) => {
            end.getBoundingClientRect = () => ({ bottom: 100 }) as DOMRect;
        };

        // the first frames of a smooth scroll leave the end in view
        it('keeps not following while the scroll after unfollow is on its way', () => {
            const { end, hook } = setupWithList();
            endInView(end);

            act(() => hook.result.current.unfollow());
            window.dispatchEvent(new Event('scroll'));
            resize();

            expect(end.scrollIntoView).not.toHaveBeenCalled();
        });

        it('follows again once the visitor comes back to the end after the scroll', () => {
            const { end, hook } = setupWithList();
            endInView(end);

            act(() => hook.result.current.unfollow());
            window.dispatchEvent(new Event('scrollend'));
            window.dispatchEvent(new Event('scroll'));
            resize();

            expect(end.scrollIntoView).toHaveBeenCalled();
        });

        // a scroll that never ends (none needed, or no scrollend event)
        it('counts the scroll as ended after a while', () => {
            jest.useFakeTimers();
            try {
                const { end, hook } = setupWithList();
                endInView(end);

                act(() => hook.result.current.unfollow());
                act(() => jest.advanceTimersByTime(JUMP_MAX_DURATION_MS));
                window.dispatchEvent(new Event('scroll'));
                resize();

                expect(end.scrollIntoView).toHaveBeenCalled();
            } finally {
                jest.useRealTimers();
            }
        });
    });
});
