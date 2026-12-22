import { useDeferredValue, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    CircularProgress,
    Dialog,
    List,
    ListItem,
    ListItemButton,
    TextField,
    Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { StoredDiscussion } from './aiSearchStorage';
import {
    searchEntries,
    searchWords,
    toSearchEntries,
} from './discussionSearch';
import { useDiscussionsForSearch } from './useDiscussionsForSearch';

type AiSearchDiscussionSearchDialogProps = {
    open: boolean;
    discussions: StoredDiscussion[];
    onClose(): void;
    // the popup is already closing: the caller only opens the message
    // words: what was looked for, to highlight it in the message
    onSelect(discussionId: string, messageId: string, words: string[]): void;
};

// Mounted only while the popup is open: each opening starts with an empty
// search and loads the discussions afresh, and closing releases them
const SearchContent = ({
    discussions,
    onClose,
    onSelect,
}: Omit<AiSearchDiscussionSearchDialogProps, 'open'>) => {
    const { translate } = useTranslate();
    const [query, setQuery] = useState('');
    const ids = useMemo(() => discussions.map(({ id }) => id), [discussions]);
    // not isLoading: without any discussion, the query is disabled and would
    // say it is loading forever (react-query v4)
    const { data, isInitialLoading, isError } = useDiscussionsForSearch(ids);

    const entries = useMemo(
        () => toSearchEntries(discussions, data ?? []),
        [discussions, data],
    );
    // the field follows each keystroke; the search, after the visitor
    const deferredQuery = useDeferredValue(query);
    const search = useMemo(
        () => searchEntries(entries, deferredQuery),
        [entries, deferredQuery],
    );

    return (
        <>
            <Box sx={{ padding: '8px 24px' }}>
                <TextField
                    autoFocus
                    fullWidth
                    variant="standard"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={translate('ai_search_search_placeholder')}
                    InputProps={{ disableUnderline: true }}
                    inputProps={{
                        'aria-label': translate('ai_search_search_placeholder'),
                    }}
                />
            </Box>
            {/* nothing under the field until there is something to show */}
            <Box
                sx={{ padding: '0 24px 16px', '&:empty': { display: 'none' } }}
            >
                {isInitialLoading ? (
                    // only once searched: the popup keeps its height meanwhile
                    searchWords(query).length > 0 && (
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress
                                size={24}
                                aria-label={translate('loading')}
                            />
                        </Box>
                    )
                ) : isError ? (
                    <Alert severity="error">
                        {translate('ai_search_search_error')}
                    </Alert>
                ) : (
                    search && (
                        <>
                            {search.results.length === 0 ? (
                                <Typography color="text.secondary">
                                    {translate('ai_search_search_no_result')}
                                </Typography>
                            ) : (
                                <List disablePadding>
                                    {search.results.map((result) => (
                                        <ListItem
                                            key={`${result.discussionId}/${result.messageId}`}
                                            disablePadding
                                        >
                                            <ListItemButton
                                                onClick={() => {
                                                    onClose();
                                                    onSelect(
                                                        result.discussionId,
                                                        result.messageId,
                                                        search.words,
                                                    );
                                                }}
                                                sx={{
                                                    borderRadius: '4px',
                                                    gap: '16px',
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                    }}
                                                >
                                                    <Typography>
                                                        {result.cutStart
                                                            ? '“…'
                                                            : '“'}
                                                        {result.extract.map(
                                                            (part, index) =>
                                                                part.match ? (
                                                                    <strong
                                                                        key={
                                                                            index
                                                                        }
                                                                    >
                                                                        {
                                                                            part.text
                                                                        }
                                                                    </strong>
                                                                ) : (
                                                                    part.text
                                                                ),
                                                        )}
                                                        {result.cutEnd
                                                            ? '…”'
                                                            : '”'}
                                                    </Typography>
                                                    <Typography
                                                        variant="body2"
                                                        color="text.secondary"
                                                    >
                                                        {result.title ||
                                                            translate(
                                                                'ai_search_untitled_discussion',
                                                            )}
                                                    </Typography>
                                                </Box>
                                                <ArrowForwardIcon
                                                    fontSize="small"
                                                    aria-hidden
                                                />
                                            </ListItemButton>
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                            {search.hasMore && (
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ marginTop: '8px' }}
                                >
                                    {translate('ai_search_search_more')}
                                </Typography>
                            )}
                        </>
                    )
                )}
            </Box>
        </>
    );
};

export const AiSearchDiscussionSearchDialog = ({
    open,
    ...props
}: AiSearchDiscussionSearchDialogProps) => {
    const { translate } = useTranslate();
    return (
        <Dialog
            open={open}
            onClose={props.onClose}
            fullWidth
            maxWidth="md"
            // near the top, so the list grows downwards
            sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
            PaperProps={{
                'aria-label': translate('ai_search_search_discussions'),
                sx: { marginTop: '10vh' },
            }}
        >
            <SearchContent {...props} />
        </Dialog>
    );
};
