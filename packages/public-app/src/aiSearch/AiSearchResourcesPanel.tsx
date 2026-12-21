import {
    useEffect,
    useRef,
    type FocusEvent,
    type KeyboardEvent,
    type RefObject,
} from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import { getResourceUri, type AiSearchDocument } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { SidePanel } from '@lodex/frontend-common/components/SidePanel';
import ExpandableResourceCard from '@lodex/frontend-common/formats/utils/components/ExpandableResourceCard';
import { RESOURCES_PANEL_WIDTH } from './aiSearchLayout';
import { NAV_BAR_HEIGHT } from '../menu/navBarLayout';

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
    const showInDiscussionLabel = translate('ai_search_show_in_discussion');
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
        <SidePanel
            variant="persistent"
            open={open}
            onClose={onClose}
            width={RESOURCES_PANEL_WIDTH}
            title={translate('ai_search_cited_sources')}
            count={translate('ai_search_cited_count', {
                smart_count: documents.length,
            })}
            closeLabel={translate('ai_search_close_resources')}
            closeButtonRef={closeRef}
            PaperProps={{
                ref: paperRef,
                id: AI_SEARCH_RESOURCES_ID,
                onKeyDown: handleKeyDown,
                sx: { height: `calc(100% - ${NAV_BAR_HEIGHT}px)` },
            }}
        >
            <Box
                component="ul"
                sx={{ listStyle: 'none', margin: 0, padding: 0 }}
            >
                {documents.map(({ uri, title }) => (
                    <li
                        key={uri}
                        onPointerEnter={() => hover(uri)}
                        onPointerLeave={() => hover(null)}
                        onFocus={() => focus(uri)}
                        onBlur={handleBlur}
                    >
                        <ExpandableResourceCard
                            to={getResourceUri({ uri })}
                            target="_blank"
                            title={title ?? undefined}
                            // the whole title: the action replaces the unfold arrow
                            lines={{ title: 0 }}
                            afterDescription={() => (
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    {uri}
                                </Typography>
                            )}
                            action={
                                <Tooltip title={showInDiscussionLabel}>
                                    <IconButton
                                        size="small"
                                        aria-label={showInDiscussionLabel}
                                        onClick={() => onShowInDiscussion(uri)}
                                        sx={{
                                            marginTop: '4px',
                                            marginRight: '4px',
                                        }}
                                    >
                                        <FindInPageOutlinedIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            }
                        />
                    </li>
                ))}
            </Box>
        </SidePanel>
    );
};
