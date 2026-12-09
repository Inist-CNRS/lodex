import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    Alert,
    Badge,
    Box,
    GlobalStyles,
    IconButton,
    Link,
    Tooltip,
    Typography,
    alpha,
} from '@mui/material';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchInput } from './AiSearchInput';
import { AiSearchMessageList } from './AiSearchMessageList';
import { forgetDiscussionId, getStoredDiscussionId } from './aiSearchStorage';
import { useAiSearchConfig } from './useAiSearchConfig';
import { isPending, useAiSearchDiscussion } from './useAiSearchDiscussion';
import { useSendAiSearchQuestion } from './useSendAiSearchQuestion';
import { useFollowDiscussion } from './useFollowDiscussion';
import {
    BESIDE_DISCUSSION_QUERY,
    COLUMN_WIDTH,
    NAV_BAR_HEIGHT,
    RESOURCES_PANEL_WIDTH,
} from './aiSearchLayout';
import {
    AI_SEARCH_RESOURCES_ID,
    AiSearchResourcesPanel,
} from './AiSearchResourcesPanel';
import { citedDocuments } from './citedDocuments';
import { HIGHLIGHT_NAME, useCitationHighlight } from './useCitationHighlight';

// the input and its padding, kept above the menu
const INPUT_AREA_HEIGHT = 88;

// plain CSS values: the public theme does not scale the spacing shorthands
// (mx, py, gap: 3…) like the default MUI theme
const column = {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    width: '100%',
    maxWidth: COLUMN_WIDTH,
    margin: '0 auto',
} as const;

const centeredColumn = { ...column, justifyContent: 'center' } as const;

// no layout effect on the server (React warns): the page is server-rendered too
const useClientLayoutEffect =
    typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const AiSearchPage = () => {
    const { translate } = useTranslate();
    const { data: config, isLoading: isConfigLoading } = useAiSearchConfig();
    const [discussionId, setDiscussionId] = useState(getStoredDiscussionId);
    const [draft, setDraft] = useState('');
    const [sendError, setSendError] = useState<string | null>(null);
    const [animateMessageId, setAnimateMessageId] = useState<string | null>(
        null,
    );

    const discussion = useAiSearchDiscussion(discussionId);
    const { sendQuestion, isSending } = useSendAiSearchQuestion(discussionId);

    const messages = useMemo(
        () => discussion.data?.messages ?? [],
        [discussion.data],
    );
    const pending = isPending(messages);
    // not the answer being typed: its chips are not all in the page yet
    const cited = useMemo(
        () =>
            citedDocuments(
                messages.filter(({ id }) => id !== animateMessageId),
            ),
        [messages, animateMessageId],
    );
    const [resourcesOpen, setResourcesOpen] = useState(false);

    const { list, listRef, endRef } = useFollowDiscussion(messages.length);
    const { highlight, showNext, clear } = useCitationHighlight(list);
    const resourcesButtonRef = useRef<HTMLButtonElement>(null);

    // the resources belong to their discussion (forgotten when full or gone)
    useEffect(() => {
        setResourcesOpen(false);
        clear();
    }, [discussionId, clear]);

    // the stored discussion does not exist anymore (already forgotten)
    useEffect(() => {
        if (discussion.error?.code === 404) {
            setDiscussionId(null);
        }
    }, [discussion.error]);

    // the assistant message that just went from pending to done in this session
    // (layout effect: the answer must never be painted in full before it is typed)
    const pendingIdRef = useRef<string | null>(null);
    useClientLayoutEffect(() => {
        const last = messages[messages.length - 1];
        if (last?.role === 'assistant' && last.status === 'pending') {
            pendingIdRef.current = last.id;
            return;
        }
        const justAnswered = messages.find(
            ({ id, status }) =>
                id === pendingIdRef.current && status === 'done',
        );
        if (justAnswered) {
            setAnimateMessageId(justAnswered.id);
            pendingIdRef.current = null;
        }
    }, [messages]);

    // an error belongs to the moment it happened
    // (not cleared when the discussion id changes: a full discussion is
    // forgotten while its error is shown)
    useEffect(() => {
        setSendError(null);
    }, [pending]);

    const endTyping = useCallback(() => setAnimateMessageId(null), []);

    const closeResources = () => {
        clear();
        setResourcesOpen(false);
    };

    // on a screen too narrow for both, the panel hides the citation shown
    const showInDiscussion = (uri: string) => {
        if (!window.matchMedia?.(BESIDE_DISCUSSION_QUERY).matches) {
            setResourcesOpen(false);
        }
        showNext(uri);
    };

    const handleSend = async (question: string) => {
        setSendError(null);
        const result = await sendQuestion(question);
        if (!result) {
            // a question is already being sent
            return;
        }
        if ('error' in result) {
            setSendError(translate(result.error));
            if (result.error === 'ai_search_discussion_full') {
                // the next question starts a new discussion
                forgetDiscussionId();
                setDiscussionId(null);
            }
            return;
        }
        setDraft('');
        setDiscussionId(result.discussionId);
    };

    if (isConfigLoading || (discussionId && discussion.isLoading)) {
        return null;
    }

    if (!config?.enabled) {
        return (
            <Box sx={{ ...centeredColumn, minHeight: '60vh' }}>
                <Typography
                    variant="h6"
                    component="p"
                    color="text.secondary"
                    textAlign="center"
                >
                    {translate('ai_search_disabled')}
                </Typography>
            </Box>
        );
    }

    const hasDiscussion = messages.length > 0 || !!sendError;
    const disabled = pending || isSending;

    const documentationLink = config.documentationUrl ? (
        <Link
            href={config.documentationUrl}
            target="_blank"
            rel="noopener noreferrer"
        >
            {translate('ai_search_how_it_works')}
        </Link>
    ) : null;

    if (!hasDiscussion) {
        return (
            <Box
                sx={{
                    ...centeredColumn,
                    minHeight: '60vh',
                    alignItems: 'center',
                }}
            >
                <Typography variant="h2" component="h1" fontWeight="bold">
                    {translate('ai_search_greeting')}
                </Typography>
                <Box sx={{ width: '100%' }}>
                    <AiSearchInput
                        placeholder={translate('ai_search_placeholder')}
                        disabled={disabled}
                        value={draft}
                        onChange={setDraft}
                        onSend={handleSend}
                        maxLength={config.maxQuestionLength}
                    />
                </Box>
                {documentationLink}
            </Box>
        );
    }

    return (
        <>
            <Box
                sx={{
                    ...column,
                    paddingTop: '24px',
                    // the input stays at the bottom of the screen, even when the
                    // discussion is shorter than the screen
                    minHeight: `calc(100vh - ${NAV_BAR_HEIGHT}px)`,
                    // the resources panel is beside the discussion when both fit,
                    // over it on a narrow screen
                    ...(resourcesOpen && {
                        [`@media ${BESIDE_DISCUSSION_QUERY}`]: {
                            marginRight: `max(${RESOURCES_PANEL_WIDTH}px, calc((100% - ${COLUMN_WIDTH}px) / 2))`,
                        },
                    }),
                }}
            >
                {documentationLink && (
                    <Box sx={{ textAlign: 'right' }}>{documentationLink}</Box>
                )}
                <Box ref={listRef} sx={{ ...column, flexGrow: 1 }}>
                    <AiSearchMessageList
                        messages={messages}
                        animateMessageId={animateMessageId}
                        onTyped={endTyping}
                    />
                    {sendError && <Alert severity="error">{sendError}</Alert>}
                </Box>
                <Box
                    ref={endRef}
                    sx={{
                        scrollMarginBottom: `${NAV_BAR_HEIGHT + INPUT_AREA_HEIGHT}px`,
                    }}
                />
                <Box
                    sx={{
                        position: 'sticky',
                        bottom: `${NAV_BAR_HEIGHT}px`,
                        bgcolor: 'background.paper',
                        padding: '16px 0',
                    }}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'flex-end',
                            gap: '8px',
                        }}
                    >
                        <Box sx={{ flexGrow: 1 }}>
                            <AiSearchInput
                                placeholder={translate(
                                    'ai_search_follow_up_placeholder',
                                )}
                                disabled={disabled}
                                value={draft}
                                onChange={setDraft}
                                onSend={handleSend}
                                maxLength={config.maxQuestionLength}
                            />
                        </Box>
                        {cited.length > 0 && (
                            // always at hand, however long the discussion
                            <Tooltip
                                title={translate('ai_search_see_all_resources')}
                            >
                                <IconButton
                                    ref={resourcesButtonRef}
                                    aria-label={translate(
                                        'ai_search_see_all_resources',
                                    )}
                                    aria-expanded={resourcesOpen}
                                    aria-controls={AI_SEARCH_RESOURCES_ID}
                                    onClick={() =>
                                        resourcesOpen
                                            ? closeResources()
                                            : setResourcesOpen(true)
                                    }
                                    sx={{
                                        width: 56,
                                        height: 56,
                                        borderRadius: '4px',
                                        border: 1,
                                        borderColor: 'divider',
                                        color: resourcesOpen
                                            ? 'primary.main'
                                            : 'text.secondary',
                                    }}
                                >
                                    <Badge
                                        badgeContent={cited.length}
                                        color="primary"
                                        max={99}
                                    >
                                        <LibraryBooksOutlinedIcon />
                                    </Badge>
                                </IconButton>
                            </Tooltip>
                        )}
                    </Box>
                </Box>
            </Box>
            <GlobalStyles
                styles={(theme) => ({
                    [`::highlight(${HIGHLIGHT_NAME})`]: {
                        backgroundColor: alpha(theme.palette.primary.main, 0.2),
                    },
                })}
            />
            <AiSearchResourcesPanel
                open={resourcesOpen}
                onClose={closeResources}
                documents={cited}
                onHighlight={highlight}
                onShowInDiscussion={showInDiscussion}
                returnFocusRef={resourcesButtonRef}
            />
        </>
    );
};

export default AiSearchPage;
