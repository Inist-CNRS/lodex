import { useEffect, useRef, useState } from 'react';

// how close to the end of the discussion still counts as "reading the end"
const FOLLOW_THRESHOLD_PX = 120;

/**
 * Keeps the end of the discussion in view, like a chat:
 * - a new message (the visitor's question) always scrolls to the end;
 * - while the discussion grows (the answer being typed), the page follows
 *   only a visitor who is reading the end: one who scrolled up to read an
 *   earlier answer is left where they are.
 *
 * Returns the discussion element (`list`) and the refs to set: `listRef` on the discussion, `endRef` on an
 * element right after it (its scroll-margin-bottom keeps it above the fixed
 * input and menu). `listRef` is a callback ref: the discussion is rendered
 * after the page has loaded, not when the hook first runs.
 */
export const useFollowDiscussion = (messageCount: number) => {
    const [list, listRef] = useState<HTMLElement | null>(null);
    const endRef = useRef<HTMLDivElement | null>(null);
    const followRef = useRef(true);

    const scrollToEnd = (behavior: ScrollBehavior) =>
        endRef.current?.scrollIntoView?.({ block: 'end', behavior });

    // follow again once the visitor comes back to the end
    useEffect(() => {
        const onScroll = () => {
            const end = endRef.current;
            if (!end) {
                return;
            }
            const marginBottom =
                parseFloat(getComputedStyle(end).scrollMarginBottom) || 0;
            followRef.current =
                end.getBoundingClientRect().bottom <=
                window.innerHeight - marginBottom + FOLLOW_THRESHOLD_PX;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // a new message: always to the end
    useEffect(() => {
        if (messageCount === 0) {
            return;
        }
        followRef.current = true;
        const reducedMotion = !!window.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        scrollToEnd(reducedMotion ? 'auto' : 'smooth');
    }, [messageCount, list]);

    // the discussion grows (typing, thinking): follow if reading the end
    useEffect(() => {
        if (!list || typeof ResizeObserver === 'undefined') {
            return;
        }
        const observer = new ResizeObserver(() => {
            if (followRef.current) {
                scrollToEnd('auto');
            }
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, [list]);

    return { list, listRef, endRef };
};
