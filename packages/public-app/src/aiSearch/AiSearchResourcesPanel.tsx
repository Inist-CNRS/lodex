import { useEffect, useId, useRef, type FocusEvent } from 'react';
import {
    Box,
    Button,
    Drawer,
    GlobalStyles,
    IconButton,
    Typography,
    alpha,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import type { AiSearchDocument } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { CitedResourceLink } from './CitedResourceLink';
import { NAV_BAR_HEIGHT, RESOURCES_PANEL_WIDTH } from './aiSearchLayout';
import { HIGHLIGHT_NAME } from './useCitationHighlight';

// the panel, for the aria-controls of the button opening it
export const AI_SEARCH_RESOURCES_ID = 'ai-search-resources';

type AiSearchResourcesPanelProps = {
    open: boolean;
    onClose: () => void;
    documents: AiSearchDocument[];
    // the resource whose citing sentences are highlighted, null for none
    onHighlight: (uri: string | null) => void;
    onShowInDiscussion: (uri: string) => void;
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
}: AiSearchResourcesPanelProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const closeRef = useRef<HTMLButtonElement>(null);

    // opened: the keyboard goes on from the panel, not from the button
    useEffect(() => {
        if (open) {
            closeRef.current?.focus();
        }
    }, [open]);

    // the focus moving between the link and the button of a row keeps it
    const handleBlur = (event: FocusEvent<HTMLElement>) => {
        const next = event.relatedTarget as Node | null;
        if (!next || !event.currentTarget.contains(next)) {
            onHighlight(null);
        }
    };

    return (
        <Drawer
            anchor="right"
            variant="persistent"
            open={open}
            PaperProps={{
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
            <GlobalStyles
                styles={(theme) => ({
                    [`::highlight(${HIGHLIGHT_NAME})`]: {
                        backgroundColor: alpha(theme.palette.primary.main, 0.2),
                    },
                })}
            />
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
                        onPointerEnter={() => onHighlight(document.uri)}
                        onPointerLeave={() => onHighlight(null)}
                        onFocus={() => onHighlight(document.uri)}
                        onBlur={handleBlur}
                        sx={{ paddingBottom: '4px' }}
                    >
                        <CitedResourceLink {...document} />
                        <Button
                            size="small"
                            onClick={() => onShowInDiscussion(document.uri)}
                            sx={{ marginLeft: '4px' }}
                        >
                            {translate('ai_search_show_in_discussion')}
                        </Button>
                    </Box>
                ))}
            </Box>
        </Drawer>
    );
};
