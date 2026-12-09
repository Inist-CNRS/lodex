import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type FocusEvent,
    type KeyboardEvent,
    type MouseEvent,
    type PointerEvent,
} from 'react';
import { Box } from '@mui/material';
// a layout effect in the browser, a plain effect on the server
import { unstable_useEnhancedEffect as useEnhancedEffect } from '@mui/material/utils';
import { useHistory } from 'react-router-dom';
import type { AiSearchMessage } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchCitationPanel } from './AiSearchCitationPanel';
import {
    AI_SEARCH_ANSWER_CLASS,
    AiSearchCopyAnswerButton,
} from './AiSearchCopyAnswerButton';
import { renderAnswer } from './renderAnswer';
import { useTypewriter } from './useTypewriter';

// time to move the mouse from a chip to its panel
const CLOSE_DELAY_MS = 200;

// the chip or "+N" of a citation group, around an event target
const citationOf = (target: EventTarget | null): Element | null =>
    target instanceof Element ? target.closest('[data-citation]') : null;

const groupOf = (element: Element): number =>
    Number(element.getAttribute('data-citation'));

const isMore = (element: Element) =>
    element.classList.contains('ai-search-citation-more');

const chipOf = (answer: HTMLElement | null, group: number) =>
    answer?.querySelector<HTMLElement>(
        `.ai-search-citation[data-citation="${group}"]`,
    ) ?? null;

type AiSearchAnswerProps = {
    message: AiSearchMessage;
    animate?: boolean;
    // the answer is fully revealed (at once when it is not animated)
    onTyped?: () => void;
};

export const AiSearchAnswer = ({
    message,
    animate,
    onTyped,
}: AiSearchAnswerProps) => {
    const { translate } = useTranslate();
    const revealed = useTypewriter(message.content, !!animate);
    const typed = revealed === message.content;
    useEffect(() => {
        if (animate && typed) {
            onTyped?.();
        }
    }, [animate, typed, onTyped]);
    const history = useHistory();
    const toHref = useCallback(
        (pathname: string) => history.createHref({ pathname }),
        [history],
    );
    // renderAnswer escapes every text: its output is the only HTML injected
    const moreLabel = useCallback(
        (count: number) =>
            translate('ai_search_show_cited_sources', { smart_count: count }),
        [translate],
    );
    const { html, citations } = useMemo(
        () =>
            renderAnswer(revealed, message.documents ?? [], {
                toHref,
                moreLabel,
            }),
        [revealed, message.documents, toHref, moreLabel],
    );

    // the group whose panel is open
    const [open, setOpen] = useState<number | null>(null);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const answerRef = useRef<HTMLDivElement>(null);
    // state, not a ref: the Popper mounts the panel one render after opening
    const [panel, setPanel] = useState<HTMLDivElement | null>(null);
    // opened from the keyboard: the focus goes to the panel's first link,
    // once it is there (it may already be: focusing "+N" opens it)
    const [focusPanel, setFocusPanel] = useState(false);
    const closeTimer = useRef<ReturnType<typeof setTimeout>>();
    // the focus given back to a chip on Escape must not reopen its panel
    const ignoreFocus = useRef(false);
    // between a touch and its click: the browser focuses the tapped chip
    const tapping = useRef(false);

    // the answer's HTML is replaced at each typed word: anchor the panel on
    // the chip now in the page, not on the one that was hovered
    useEnhancedEffect(() => {
        setAnchor(open === null ? null : chipOf(answerRef.current, open));
        answerRef.current
            ?.querySelectorAll('.ai-search-citation-more')
            .forEach((more) =>
                more.setAttribute(
                    'aria-expanded',
                    String(groupOf(more) === open),
                ),
            );
    }, [html, open]);

    useEffect(() => {
        if (panel && focusPanel) {
            setFocusPanel(false);
            panel.querySelector<HTMLElement>('a')?.focus();
        }
    }, [panel, focusPanel]);

    const cancelClose = useCallback(() => clearTimeout(closeTimer.current), []);
    useEffect(() => cancelClose, [cancelClose]);

    // every change of the open group cancels a pending close
    const openGroup = (group: number | null) => {
        cancelClose();
        setOpen(group);
    };

    // the mouse leaving does not close a panel that has the keyboard focus:
    // the focus would drop to the page
    const scheduleClose = () => {
        cancelClose();
        if (panel?.contains(document.activeElement)) {
            return;
        }
        closeTimer.current = setTimeout(() => setOpen(null), CLOSE_DELAY_MS);
    };

    const closeToChip = () => {
        if (open === null) {
            return;
        }
        openGroup(null);
        ignoreFocus.current = true;
        chipOf(answerRef.current, open)?.focus();
        ignoreFocus.current = false;
    };

    // a chip or "+N" of this answer: the other answers number their groups
    // from 0 too
    const ownCitationOf = (target: EventTarget | null) => {
        const citation = citationOf(target);
        return citation && answerRef.current?.contains(citation)
            ? citation
            : null;
    };

    // a touch screen emulates a hover before a tap: the tap must follow the
    // chip's link, not open the panel
    const handlePointerOver = (event: PointerEvent) => {
        const citation = citationOf(event.target);
        if (citation && event.pointerType !== 'touch') {
            openGroup(groupOf(citation));
        }
    };

    const handlePointerOut = (event: PointerEvent) => {
        const citation = citationOf(event.target);
        if (!citation) {
            return;
        }
        const next = ownCitationOf(event.relatedTarget);
        if (next && groupOf(next) === groupOf(citation)) {
            return;
        }
        scheduleClose();
    };

    const handlePointerDown = (event: PointerEvent) => {
        tapping.current = event.pointerType === 'touch';
    };

    const handlePointerCancel = () => {
        tapping.current = false;
    };

    const handleFocus = (event: FocusEvent) => {
        const citation = citationOf(event.target);
        if (citation && !ignoreFocus.current && !tapping.current) {
            openGroup(groupOf(citation));
        }
    };

    // the focus left a chip or the panel: closed, unless it went to the
    // other one
    const handleBlur = (event: FocusEvent) => {
        const next = event.relatedTarget as Node | null;
        if (next && panel?.contains(next)) {
            return;
        }
        const citation = ownCitationOf(next);
        if (citation && groupOf(citation) === open) {
            return;
        }
        openGroup(null);
    };

    const handleAnswerBlur = (event: FocusEvent) => {
        if (citationOf(event.target)) {
            handleBlur(event);
        }
    };

    const handleClick = (event: MouseEvent) => {
        tapping.current = false;
        const citation = citationOf(event.target);
        // a tap on "+N" opens the panel; one on the chip follows its link
        if (citation && isMore(citation)) {
            event.preventDefault();
            openGroup(groupOf(citation));
        }
    };

    // on the answer and on the panel, whose links are not citations
    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            closeToChip();
            return;
        }
        const citation = citationOf(event.target);
        if (
            citation &&
            isMore(citation) &&
            (event.key === 'Enter' || event.key === ' ')
        ) {
            event.preventDefault();
            setFocusPanel(true);
            openGroup(groupOf(citation));
        }
    };

    return (
        <Box
            className={AI_SEARCH_ANSWER_CLASS}
            sx={{ alignSelf: 'flex-start' }}
        >
            <Box
                ref={answerRef}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
                onPointerDown={handlePointerDown}
                onPointerCancel={handlePointerCancel}
                onFocus={handleFocus}
                onBlur={handleAnswerBlur}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                aria-live="polite"
                // screen readers wait for the whole answer instead of each word
                aria-busy={revealed !== message.content}
                sx={{
                    overflowWrap: 'anywhere',
                    '& > :first-of-type': { marginTop: 0 },
                    '& > :last-child': { marginBottom: 0 },
                    '& .ai-search-citation': {
                        display: 'inline-block',
                        verticalAlign: 'baseline',
                        margin: '0 4px',
                        padding: '0 8px',
                        borderRadius: '12px',
                        bgcolor: 'grey.200',
                        color: 'text.secondary',
                        fontSize: '0.75rem',
                        textDecoration: 'none',
                        cursor: 'pointer',
                    },
                    '& .ai-search-citation-more': {
                        color: 'text.secondary',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                    },
                }}
                dangerouslySetInnerHTML={{ __html: html }}
            />
            <AiSearchCitationPanel
                anchor={anchor}
                documents={open === null ? [] : citations[open] ?? []}
                onPointerEnter={cancelClose}
                onPointerLeave={scheduleClose}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                panelRef={setPanel}
            />
            {typed && (
                <AiSearchCopyAnswerButton message={message} toHref={toHref} />
            )}
        </Box>
    );
};
