import type { FocusEvent, KeyboardEvent, Ref } from 'react';
import { Box, Paper, Popper } from '@mui/material';
import type { AiSearchDocument } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { CitedResourceLink } from './CitedResourceLink';

type AiSearchCitationPanelProps = {
    // closed when null
    anchor: HTMLElement | null;
    documents: AiSearchDocument[];
    // pointer events, like the chips: a browser fires all the pointer events
    // of a move before its mouse events
    onPointerEnter: () => void;
    onPointerLeave: () => void;
    onKeyDown: (event: KeyboardEvent) => void;
    onBlur: (event: FocusEvent) => void;
    panelRef: Ref<HTMLDivElement>;
};

// the resources cited by one chip of an answer, each opened in a new tab
export const AiSearchCitationPanel = ({
    anchor,
    documents,
    onPointerEnter,
    onPointerLeave,
    onKeyDown,
    onBlur,
    panelRef,
}: AiSearchCitationPanelProps) => {
    const { translate } = useTranslate();

    return (
        <Popper
            open={!!anchor}
            anchorEl={anchor}
            placement="bottom-start"
            // right after the answer in the DOM: Tab reaches it after the last
            // chip of the answer, Enter on "+N" moves the focus into it
            disablePortal
            sx={{ zIndex: 'tooltip' }}
        >
            <Paper
                ref={panelRef}
                role="dialog"
                aria-label={translate('ai_search_cited_sources')}
                elevation={4}
                onPointerEnter={onPointerEnter}
                onPointerLeave={onPointerLeave}
                onKeyDown={onKeyDown}
                onBlur={onBlur}
                sx={{
                    maxWidth: 360,
                    padding: '4px 0',
                    marginTop: '4px',
                    borderRadius: '8px',
                }}
            >
                {/* the istex theme paints blue the non-div children of a dialog */}
                <Box>
                    <Box
                        component="ul"
                        sx={{ listStyle: 'none', margin: 0, padding: 0 }}
                    >
                        {documents.map((document) => (
                            <li key={document.uri}>
                                <CitedResourceLink document={document} />
                            </li>
                        ))}
                    </Box>
                </Box>
            </Paper>
        </Popper>
    );
};
