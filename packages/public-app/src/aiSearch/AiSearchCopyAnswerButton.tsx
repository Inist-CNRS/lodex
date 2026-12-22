import { useEffect, useRef, useState } from 'react';
import { Box, IconButton, Tooltip } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import copy from 'copy-to-clipboard';
import type { AiSearchMessage } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { answerToText } from './answerToText';

// how long "Copied" stays shown
const FEEDBACK_MS = 2000;
// the live region is emptied first, then filled after this delay: a second
// copy within FEEDBACK_MS is announced again
const ANNOUNCE_DELAY_MS = 100;

const LABELS = {
    idle: 'ai_search_copy_answer',
    copied: 'ai_search_answer_copied',
    failed: 'ai_search_copy_failed',
} as const;

type CopyState = keyof typeof LABELS;

// read by screen readers, not shown
const visuallyHidden = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    border: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
} as const;

// the class of the answer whose hover or focus shows the button
export const AI_SEARCH_ANSWER_CLASS = 'ai-search-answer';

// copies an answer as plain text, its sources listed with their full url
export const AiSearchCopyAnswerButton = ({
    message,
    toHref,
}: {
    message: AiSearchMessage;
    // prefixes a resource path with the base of the site, as the chips do
    toHref: (pathname: string) => string;
}) => {
    const { translate } = useTranslate();
    const [state, setState] = useState<CopyState>('idle');
    // the tooltip on hover or focus; the feedback opens it anyway
    const [hovered, setHovered] = useState(false);
    // the text read by screen readers
    const [announced, setAnnounced] = useState('');
    const timer = useRef<ReturnType<typeof setTimeout>>();
    const announceTimer = useRef<ReturnType<typeof setTimeout>>();
    useEffect(
        () => () => {
            clearTimeout(timer.current);
            clearTimeout(announceTimer.current);
        },
        [],
    );

    const show = (next: CopyState) => {
        clearTimeout(timer.current);
        clearTimeout(announceTimer.current);
        setState(next);
        setAnnounced('');
        announceTimer.current = setTimeout(
            () => setAnnounced(translate(LABELS[next])),
            ANNOUNCE_DELAY_MS,
        );
        timer.current = setTimeout(() => {
            setState('idle');
            setAnnounced('');
        }, FEEDBACK_MS);
    };

    const handleClick = () => {
        const text = answerToText(message.content, message.documents ?? [], {
            toHref: (pathname) => window.location.origin + toHref(pathname),
            sourcesLabel: translate('ai_search_copied_sources'),
        });
        // copy-to-clipboard also copies on a site served over http, where
        // the browser has no navigator.clipboard
        show(
            copy(text, { message: translate('ai_search_copy_prompt') })
                ? 'copied'
                : 'failed',
        );
    };

    return (
        <Box
            sx={{
                marginTop: '4px',
                // shown on hover or keyboard focus of the answer, always on a
                // touch screen; kept in the layout: the page never jumps
                opacity: 0,
                [`.${AI_SEARCH_ANSWER_CLASS}:hover &, .${AI_SEARCH_ANSWER_CLASS}:focus-within &`]:
                    { opacity: 1 },
                '@media (hover: none)': { opacity: 1 },
            }}
        >
            <Tooltip
                title={translate(LABELS[state])}
                // controlled from the start: the feedback stays shown, even
                // after a tap (a touch screen has no hover) or once the mouse
                // is gone
                open={hovered || state !== 'idle'}
                onOpen={() => setHovered(true)}
                onClose={() => setHovered(false)}
            >
                <IconButton
                    size="small"
                    aria-label={translate('ai_search_copy_answer')}
                    onClick={handleClick}
                >
                    <ContentCopyIcon fontSize="small" />
                </IconButton>
            </Tooltip>
            <Box
                component="span"
                // aria-live, not role="status": the page's status is the
                // indicator of an answer being written
                aria-live="polite"
                sx={visuallyHidden}
            >
                {announced}
            </Box>
        </Box>
    );
};
