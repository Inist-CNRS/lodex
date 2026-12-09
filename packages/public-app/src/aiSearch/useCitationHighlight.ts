import { useCallback, useEffect, useRef, useState } from 'react';
import { citingSentence } from './citingSentence';
import { prefersReducedMotion } from './prefersReducedMotion';

// styled by `::highlight(ai-search-cited)`
export const HIGHLIGHT_NAME = 'ai-search-cited';

type HighlightRegistry = Map<string, unknown>;

// the CSS Custom Highlight API, when the browser has it
const highlightApi = () => {
    const { CSS, Highlight } = globalThis as any;
    return CSS?.highlights && Highlight
        ? {
              registry: CSS.highlights as HighlightRegistry,
              create: (ranges: Range[]) => new Highlight(...ranges),
          }
        : null;
};

// the chips citing `uri`, in reading order (also behind a "+N")
const chipsCiting = (container: HTMLElement, uri: string) =>
    [
        ...container.querySelectorAll<HTMLElement>(
            '.ai-search-citation[data-cites]',
        ),
    ].filter((chip) =>
        (chip.getAttribute('data-cites') ?? '').split(' ').includes(uri),
    );

const paint = (container: HTMLElement | null, uri: string | null) => {
    const api = highlightApi();
    if (!api) {
        return;
    }
    if (!container || !uri) {
        api.registry.delete(HIGHLIGHT_NAME);
        return;
    }
    api.registry.set(
        HIGHLIGHT_NAME,
        api.create(chipsCiting(container, uri).map(citingSentence)),
    );
};

/**
 * Highlights, in the discussion `container`, the sentences citing a
 * resource, and scrolls through them. The highlight follows the discussion
 * as it changes (an answer being typed replaces its HTML at each word).
 *
 * - `highlight(uri)` previews a resource (a hovered or focused row), null
 *   to end the preview;
 * - `showNext(uri)` scrolls to its next citation and keeps it highlighted,
 *   under any preview, until `clear()` or the next click in the discussion.
 */
export const useCitationHighlight = (container: HTMLElement | null) => {
    const [preview, setPreview] = useState<string | null>(null);
    const [pinned, setPinned] = useState<string | null>(null);
    const uri = preview ?? pinned;
    // the chip last scrolled to, per resource: the next one follows it, the
    // first one once it is gone (another discussion)
    const shown = useRef(new Map<string, HTMLElement>());

    useEffect(() => {
        paint(container, uri);
        if (!container || !uri) {
            return;
        }
        const observer = new MutationObserver(() => paint(container, uri));
        observer.observe(container, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        return () => {
            observer.disconnect();
            paint(container, null);
        };
    }, [container, uri]);

    // the citation shown is read, then left: a click in the discussion
    // forgets it (the panel may be closed, on a narrow screen)
    useEffect(() => {
        if (!container || !pinned) {
            return;
        }
        const forget = () => setPinned(null);
        container.addEventListener('pointerdown', forget);
        return () => container.removeEventListener('pointerdown', forget);
    }, [container, pinned]);

    const showNext = useCallback(
        (next: string) => {
            if (!container) {
                return;
            }
            const chips = chipsCiting(container, next);
            if (!chips.length) {
                return;
            }
            const last = shown.current.get(next);
            const index = (last ? chips.indexOf(last) + 1 : 0) % chips.length;
            shown.current.set(next, chips[index]);
            chips[index].scrollIntoView?.({
                block: 'center',
                behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            });
            setPinned(next);
        },
        [container],
    );

    const clear = useCallback(() => {
        setPreview(null);
        setPinned(null);
    }, []);

    return { highlight: setPreview, showNext, clear };
};
