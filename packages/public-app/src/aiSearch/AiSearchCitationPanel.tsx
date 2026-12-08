import type { FocusEvent, KeyboardEvent, Ref } from 'react';
import { Box, Paper, Popper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { getResourceUri, type AiSearchDocument } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type AiSearchCitationPanelProps = {
    // closed when null
    anchor: HTMLElement | null;
    documents: AiSearchDocument[];
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onKeyDown: (event: KeyboardEvent) => void;
    onBlur: (event: FocusEvent) => void;
    panelRef: Ref<HTMLDivElement>;
};

// the resources cited by one chip of an answer, each opened in a new tab
export const AiSearchCitationPanel = ({
    anchor,
    documents,
    onMouseEnter,
    onMouseLeave,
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
            // right after the answer in the DOM: Tab reaches it after the last chip
            disablePortal
            sx={{ zIndex: 'tooltip' }}
        >
            <Paper
                ref={panelRef}
                role="dialog"
                aria-label={translate('ai_search_cited_sources')}
                elevation={4}
                onMouseEnter={onMouseEnter}
                onMouseLeave={onMouseLeave}
                onKeyDown={onKeyDown}
                onBlur={onBlur}
                sx={{
                    maxWidth: 360,
                    padding: '4px 0',
                    marginTop: '4px',
                    borderRadius: '8px',
                }}
            >
                <Box
                    component="ul"
                    sx={{ listStyle: 'none', margin: 0, padding: 0 }}
                >
                    {documents.map(({ uri, title }) => (
                        <li key={uri}>
                            <Box
                                // the router adds the base of the site
                                component={RouterLink}
                                to={getResourceUri({ uri }) as string}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{
                                    display: 'block',
                                    padding: '6px 12px',
                                    color: 'text.primary',
                                    textDecoration: 'none',
                                    overflowWrap: 'anywhere',
                                    '&:hover, &:focus-visible': {
                                        bgcolor: 'action.hover',
                                    },
                                }}
                            >
                                {title && (
                                    <Typography
                                        variant="body2"
                                        component="span"
                                        sx={{ display: 'block' }}
                                    >
                                        {title}
                                    </Typography>
                                )}
                                <Typography
                                    variant="caption"
                                    component="span"
                                    color="text.secondary"
                                    sx={{ display: 'block' }}
                                >
                                    {uri}
                                </Typography>
                            </Box>
                        </li>
                    ))}
                </Box>
            </Paper>
        </Popper>
    );
};
