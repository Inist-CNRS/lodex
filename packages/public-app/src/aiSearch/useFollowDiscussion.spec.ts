import { renderHook } from '@testing-library/react';
import { useFollowDiscussion } from './useFollowDiscussion';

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
});
