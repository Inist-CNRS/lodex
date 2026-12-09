import {
    useEffect,
    useId,
    useRef,
    type FocusEvent,
    type KeyboardEvent,
    type RefObject,
} from 'react';
import { Box, Drawer, IconButton, Tooltip, Typography } from '@mui/material';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import { Close as CloseIcon } from '@mui/icons-material';
import type { AiSearchDocument } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { CitedResourceLink } from './CitedResourceLink';
import { NAV_BAR_HEIGHT, RESOURCES_PANEL_WIDTH } from './aiSearchLayout';

// the panel, for the aria-controls of the button opening it
export const AI_SEARCH_RESOURCES_ID = 'ai-search-resources';

type AiSearchResourcesPanelProps = {
    open: boolean;
    onClose: () => void;
    documents: AiSearchDocument[];
    // the resource whose citing sentences are highlighted, null for none
    onHighlight: (uri: string | null) => void;
    onShowInDiscussion: (uri: string) => void;
    // where the focus goes back when the panel closes with it inside
    returnFocusRef: RefObject<HTMLElement>;
};

/**
 * Every resource cited in the discussion, on the side of the page: no
 * backdrop, the highlighted sentences of the discussion stay visible.
 */
export const AiSearchResourcesPanel = ({
    open,
    onClose,
    documents,
    onHighlight,
    onShowInDiscussion,
    returnFocusRef,
}: AiSearchResourcesPanelProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const closeRef = useRef<HTMLButtonElement>(null);
    const paperRef = useRef<HTMLDivElement>(null);

    // the keyboard goes on from the panel once opened, and from the button
    // that opens it once closed (a hidden panel would drop the focus)
    useEffect(() => {
        if (open) {
            closeRef.current?.focus();
        } else if (paperRef.current?.contains(document.activeElement)) {
            returnFocusRef.current?.focus({ preventScroll: true });
        }
    }, [open, returnFocusRef]);

    // the hovered row is previewed, else the focused one: the mouse passing
    // over the rows does not lose the keyboard's
    const hovered = useRef<string | null>(null);
    const focused = useRef<string | null>(null);
    const preview = () => onHighlight(hovered.current ?? focused.current);

    const hover = (uri: string | null) => {
        hovered.current = uri;
        preview();
    };

    const focus = (uri: string | null) => {
        focused.current = uri;
        preview();
    };

    // the focus moving between the link and the button of a row keeps it
    const handleBlur = (event: FocusEvent<HTMLElement>) => {
        const next = event.relatedTarget as Node | null;
        if (!next || !event.currentTarget.contains(next)) {
            focus(null);
        }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            onClose();
        }
    };

    return (
        <Drawer
            anchor="right"
            variant="persistent"
            open={open}
            PaperProps={{
                ref: paperRef,
                onKeyDown: handleKeyDown,
                role: 'region',
                'aria-labelledby': titleId,
                id: AI_SEARCH_RESOURCES_ID,
                sx: {
                    width: RESOURCES_PANEL_WIDTH,
                    maxWidth: '100vw',
                    height: `calc(100% - ${NAV_BAR_HEIGHT}px)`,
                },
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 8px 8px 12px',
                }}
            >
                <Typography variant="h6" component="h2" id={titleId}>
                    {translate('ai_search_cited_sources')}
                </Typography>
                <IconButton
                    ref={closeRef}
                    aria-label={translate('ai_search_close_resources')}
                    onClick={onClose}
                >
                    <CloseIcon />
                </IconButton>
            </Box>
            <Box
                component="ul"
                sx={{ listStyle: 'none', margin: 0, padding: 0 }}
            >
                {documents.map((document) => (
                    <Box
                        component="li"
                        key={document.uri}
                        onPointerEnter={() => hover(document.uri)}
                        onPointerLeave={() => hover(null)}
                        onFocus={() => focus(document.uri)}
                        onBlur={handleBlur}
                        sx={{ display: 'flex', alignItems: 'flex-start' }}
                    >
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <CitedResourceLink document={document} />
                        </Box>
                        <Tooltip
                            title={translate('ai_search_show_in_discussion')}
                        >
                            <IconButton
                                size="small"
                                aria-label={translate(
                                    'ai_search_show_in_discussion',
                                )}
                                onClick={() => onShowInDiscussion(document.uri)}
                                sx={{ marginTop: '4px', marginRight: '4px' }}
                            >
                                <FindInPageOutlinedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Box>
                ))}
            </Box>
        </Drawer>
    );
};
