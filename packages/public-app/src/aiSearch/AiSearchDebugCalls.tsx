import { useState } from 'react';
import { Box, Typography, type Theme } from '@mui/material';
import type { AiSearchDebug } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// a level of the tree: indented, with a guide line to the level it belongs to
const level = {
    marginLeft: '5px',
    paddingLeft: '14px',
    borderLeft: (theme: Theme) => `1px solid ${theme.palette.divider}`,
};

const summary = {
    cursor: 'pointer',
    width: 'fit-content',
    '&:hover': { color: 'primary.main' },
};

const code = {
    fontFamily: 'monospace',
    fontSize: '0.75rem',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
};

const isTree = (value: unknown): value is object =>
    typeof value === 'object' && value !== null;

const size = (value: object) =>
    Array.isArray(value)
        ? `[${value.length}]`
        : `{${Object.keys(value).length}}`;

// a string as written, line breaks included (the documents sent are texts)
const format = (value: unknown) =>
    typeof value === 'string' ? `"${value}"` : JSON.stringify(value);

type JsonValueProps = { name: string; value: unknown; open?: boolean };

// An object or a list folds; its content is only rendered once unfolded: an
// embedding holds a thousand numbers
export const JsonValue = ({ name, value, open = false }: JsonValueProps) => {
    const [isOpen, setOpen] = useState(open);
    const label = (
        <Box component="span" sx={{ color: 'text.secondary' }}>
            {name}:{' '}
        </Box>
    );

    if (!isTree(value)) {
        return (
            <Box sx={code}>
                {label}
                <Box
                    component="span"
                    sx={{
                        color:
                            typeof value === 'string'
                                ? 'success.dark'
                                : 'info.dark',
                    }}
                >
                    {format(value)}
                </Box>
            </Box>
        );
    }

    return (
        <Box
            component="details"
            open={isOpen}
            onToggle={(event) => setOpen(event.currentTarget.open)}
            sx={code}
        >
            <Box component="summary" sx={summary}>
                {label}
                {size(value)}
            </Box>
            {isOpen && (
                <Box sx={level}>
                    {Object.entries(value).map(([key, child]) => (
                        <JsonValue key={key} name={key} value={child} />
                    ))}
                </Box>
            )}
        </Box>
    );
};

/**
 * The calls of the ai-search routine to the web services, in the order it
 * made them, then what Lodex did with the answer.
 */
export const AiSearchDebugCalls = ({ debug }: { debug: AiSearchDebug }) => {
    const { translate } = useTranslate();
    return (
        <Box
            component="details"
            sx={{ alignSelf: 'stretch', marginTop: '8px' }}
        >
            <Typography component="summary" variant="caption" sx={summary}>
                {translate('ai_search_debug_calls')}
            </Typography>
            <Box sx={level}>
                {Object.entries(debug)
                    // the fallback is only called when the embedding failed
                    .filter(
                        ([, { request, response }]) =>
                            request != null || response != null,
                    )
                    .map(([service, { request, response }]) => (
                        <Box key={service} component="details">
                            <Typography
                                component="summary"
                                variant="body2"
                                sx={{ ...summary, fontWeight: 600 }}
                            >
                                {service}
                            </Typography>
                            <Box sx={level}>
                                {request !== undefined && (
                                    <JsonValue
                                        name={translate(
                                            'ai_search_debug_request',
                                        )}
                                        value={request}
                                        open
                                    />
                                )}
                                {response !== undefined && (
                                    <JsonValue
                                        name={translate(
                                            'ai_search_debug_response',
                                        )}
                                        value={response}
                                        open
                                    />
                                )}
                            </Box>
                        </Box>
                    ))}
            </Box>
        </Box>
    );
};
