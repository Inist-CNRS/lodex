import {
    type ReactNode,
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
    Button,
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
import {
    forgetDiscussionId,
    getStoredDiscussionId,
    storeDiscussionId,
} from './aiSearchStorage';
import { useQueryClient } from '@tanstack/react-query';
import {
    deleteAiSearchDiscussion,
    type AiSearchError,
} from './aiSearchRequest';
import { useAiSearchConfig } from './useAiSearchConfig';
import {
    aiSearchDiscussionKey,
    fetchAiSearchDiscussion,
    isFull,
    isPending,
    useAiSearchDiscussion,
    type AiSearchDiscussion,
} from './useAiSearchDiscussion';
import { useSendAiSearchQuestion } from './useSendAiSearchQuestion';
import { useAiSearchDiscussions } from './useAiSearchDiscussions';
import { AiSearchDiscussionsNav } from './AiSearchDiscussionsNav';
import { discussionTitle } from './discussionTitle';
import { useExportDiscussion } from './useExportDiscussion';
import { useFollowDiscussion } from './useFollowDiscussion';
import {
    BESIDE_DISCUSSION_QUERY,
    COLUMN_WIDTH,
    DISCUSSIONS_NAV_WIDTH,
    MOTION,
    NAV_BESIDE_DISCUSSION_QUERY,
    RESOURCES_PANEL_WIDTH,
} from './aiSearchLayout';
import { NAV_BAR_HEIGHT } from '../menu/navBarLayout';
import {
    AI_SEARCH_RESOURCES_ID,
    AiSearchResourcesPanel,
} from './AiSearchResourcesPanel';
import { citedDocuments } from './citedDocuments';
import { HIGHLIGHT_NAME, useCitationHighlight } from './useCitationHighlight';
import { FOUND_HIGHLIGHT_NAME, paintFound } from './foundHighlight';
import { prefersReducedMotion } from './prefersReducedMotion';

// how long a message found by the search stays highlighted
export const HIGHLIGHT_DURATION_MS = 3000;

// a message of the discussion shown, by its id
const messageElement = (list: HTMLElement | null, messageId: string) => {
    const id =
        typeof CSS !== 'undefined' && CSS.escape
            ? CSS.escape(messageId)
            : messageId;
    return (
        list?.querySelector<HTMLElement>(`[data-message-id="${id}"]`) ?? null
    );
};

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

// the empty screen leaves at the click on send: the texts fade out, the input
// moves down toward its place in the discussion (stays visible, disabled)
const leavingMotion = {
    '@keyframes ai-search-fade-out': { to: { opacity: 0 } },
    '@keyframes ai-search-move-down': {
        to: { transform: 'translateY(24px)' },
    },
    '@media (prefers-reduced-motion: no-preference)': {
        '&[data-leaving] > :not(.ai-search-empty-input)': {
            animation: `ai-search-fade-out ${MOTION} forwards`,
        },
        '&[data-leaving] > .ai-search-empty-input': {
            animation: `ai-search-move-down ${MOTION} forwards`,
        },
    },
} as const;

// the discussion comes in once its first question is accepted
const enteringMotion = {
    '@keyframes ai-search-enter': {
        from: { opacity: 0, transform: 'translateY(8px)' },
    },
    '@media (prefers-reduced-motion: no-preference)': {
        '&[data-entering]': { animation: `ai-search-enter ${MOTION}` },
    },
} as const;

// how the discussion came in: animated only when reached from an empty screen
type Entering = 'discussion' | 'discussion-and-nav' | null;

// the column of the discussions is beside the page when both fit, else the
// button of its drawer is above it: in the flow, so both start below the
// header of the theme, if any
// opaque: some themes (cnrs, inist…) put an illustration behind the whole page,
// and the discussion is unreadable over it
const discussionsLayout = {
    display: 'flex',
    flexDirection: 'column',
    bgcolor: 'background.default',
    minHeight: `calc(100vh - ${NAV_BAR_HEIGHT}px)`,
    [`@media ${NAV_BESIDE_DISCUSSION_QUERY}`]: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
} as const;

// beside the column, the page stays centred on the screen when it can
const besideDiscussionsNav = {
    [`@media ${NAV_BESIDE_DISCUSSION_QUERY}`]: {
        paddingTop: '24px',
        flexGrow: 1,
        minWidth: 0,
        marginLeft: `max(0px, calc((100% - ${COLUMN_WIDTH}px) / 2 - ${DISCUSSIONS_NAV_WIDTH}px))`,
    },
} as const;

// the two empty screens: the welcome of a first visit, full width and opaque
// (themes with an illustration), and a new discussion beside the column
const welcomeScreen = {
    ...leavingMotion,
    ...centeredColumn,
    maxWidth: 'none',
    padding: `0 max(16px, calc((100% - ${COLUMN_WIDTH}px) / 2))`,
    boxSizing: 'border-box',
    bgcolor: 'background.default',
    minHeight: `calc(100vh - ${NAV_BAR_HEIGHT}px)`,
} as const;

const newDiscussionScreen = {
    ...leavingMotion,
    ...centeredColumn,
    width: 'auto',
    minHeight: '60vh',
    alignItems: 'center',
    textAlign: 'center',
    ...besideDiscussionsNav,
} as const;

// no layout effect on the server (React warns): the page is server-rendered too
// the badge pushed past the icon's corner, so the icon stays visible
const BADGE_OFFSET = 'translate(75%, -75%)';

const useClientLayoutEffect =
    typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const AiSearchPage = () => {
    const { translate, locale } = useTranslate();
    const { data: config, isLoading: isConfigLoading } = useAiSearchConfig();
    const { discussions, add, rename, fill, remove } = useAiSearchDiscussions();
    const exportDiscussion = useExportDiscussion();
    const [discussionId, setDiscussionId] = useState(getStoredDiscussionId);
    // counts the discussions opened: an answer to a send opens its discussion
    // only if the visitor has not opened another one meanwhile (an id would not
    // tell two new discussions apart)
    const openCountRef = useRef(0);
    const openIdRef = useRef(discussionId);
    // deleted in this page: an answer to a question sent before the deletion
    // must not list it again
    const deletedIdsRef = useRef(new Set<string>());
    const [draft, setDraft] = useState('');
    const [sendError, setSendError] = useState<string | null>(null);
    // the API refused a question: no room left in the open discussion
    const [refusedFull, setRefusedFull] = useState(false);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const [animateMessageId, setAnimateMessageId] = useState<string | null>(
        null,
    );
    const [entering, setEntering] = useState<Entering>(null);
    // the message found by the search, scrolled to once its discussion shows
    const [messageTarget, setMessageTarget] = useState<{
        discussionId: string;
        messageId: string;
        words: string[];
    } | null>(null);
    // an object: the same message found again restarts its highlight
    const [highlighted, setHighlighted] = useState<{
        messageId: string;
        words: string[];
    } | null>(null);

    const discussion = useAiSearchDiscussion(discussionId);
    const { sendQuestion, isSending } = useSendAiSearchQuestion(discussionId);

    const messages = useMemo(
        () => discussion.data?.messages ?? [],
        [discussion.data],
    );
    const pending = isPending(messages);
    const full = refusedFull || isFull(messages, config?.maxMessages);
    // a first question refused stays on the empty screen, with its error
    const hasDiscussion = messages.length > 0 || refusedFull;
    // no discussion yet in this browser: the welcome, without the column
    const isFirstVisit = discussions.length === 0;
    // not the answer being typed: its chips are not all in the page yet
    const cited = useMemo(
        () =>
            citedDocuments(
                messages.filter(({ id }) => id !== animateMessageId),
            ),
        [messages, animateMessageId],
    );
    const [resourcesOpen, setResourcesOpen] = useState(false);

    const { list, listRef, endRef, unfollow } = useFollowDiscussion(
        messages.length,
    );
    const { highlight, showNext, clear } = useCitationHighlight(list);
    const resourcesButtonRef = useRef<HTMLButtonElement>(null);

    // the resources belong to their discussion
    useEffect(() => {
        setResourcesOpen(false);
        clear();
    }, [discussionId, clear]);

    // null: a new discussion, which exists once its first question is sent
    const openDiscussion = useCallback((id: string | null) => {
        // already open: its draft and its answer on the way are kept
        if (id === openIdRef.current) {
            return;
        }
        openIdRef.current = id;
        openCountRef.current += 1;
        setDiscussionId(id);
        if (id) {
            storeDiscussionId(id);
        } else {
            forgetDiscussionId();
        }
        setDraft('');
        setSendError(null);
        setRefusedFull(false);
        setEntering(null);
    }, []);

    const queryClient = useQueryClient();
    const openMessage = useCallback(
        (id: string, messageId: string, words: string[]) => {
            openDiscussion(id);
            setMessageTarget({ discussionId: id, messageId, words });
            const key = aiSearchDiscussionKey(id);
            const has = (discussion?: AiSearchDiscussion) =>
                !!discussion?.messages.some(({ id }) => id === messageId);
            if (has(queryClient.getQueryData<AiSearchDiscussion>(key))) {
                return;
            }
            // not loaded yet, or asked from another tab since: the discussion
            // is loaded again, and the message given up if it still lacks
            // (else the page would jump to it whenever it shows up)
            const giveUp = () =>
                setMessageTarget((target) =>
                    target?.discussionId === id &&
                    target.messageId === messageId
                        ? null
                        : target,
                );
            queryClient
                .fetchQuery<
                    AiSearchDiscussion,
                    AiSearchError
                >(key, () => fetchAiSearchDiscussion(id))
                .then((discussion) => has(discussion) || giveUp(), giveUp);
        },
        [openDiscussion, queryClient],
    );

    // declared after useFollowDiscussion: this scroll comes after the one to
    // the end of a discussion just opened
    useEffect(() => {
        if (!messageTarget) {
            return;
        }
        // another discussion opened meanwhile, or the one sought deleted (404)
        if (messageTarget.discussionId !== discussionId) {
            setMessageTarget(null);
            return;
        }
        const element = messageElement(list, messageTarget.messageId);
        if (!element) {
            // not shown yet: the discussion is loading (openMessage gives up
            // a message it does not have)
            return;
        }
        // the message stays in view while the discussion grows
        unfollow();
        // to the first word found: the top of a long answer may be far from it
        const word = paintFound(element, messageTarget.words);
        (word?.startContainer.parentElement ?? element).scrollIntoView?.({
            block: 'center',
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
        setHighlighted({
            messageId: messageTarget.messageId,
            words: messageTarget.words,
        });
        setMessageTarget(null);
    }, [messageTarget, messages, discussionId, list, unfollow]);

    // the words found, in the message, for a while
    useEffect(() => {
        if (!highlighted) {
            return;
        }
        paintFound(
            messageElement(list, highlighted.messageId),
            highlighted.words,
        );
        const timeout = setTimeout(
            () => setHighlighted(null),
            HIGHLIGHT_DURATION_MS,
        );
        return () => {
            clearTimeout(timeout);
            paintFound(null, []);
        };
    }, [highlighted, list]);

    const startNewDiscussion = useCallback(() => {
        if (!discussionId) {
            // a first question that failed: back to the greeting
            setSendError(null);
            inputRef.current?.focus();
            return;
        }
        openDiscussion(null);
    }, [discussionId, openDiscussion]);

    // the open discussion is not listed anymore: deleted here, in another tab
    // or on the server (404 below)
    const isListed = discussions.some(({ id }) => id === discussionId);
    useEffect(() => {
        if (discussionId && !isListed) {
            openDiscussion(null);
        }
    }, [discussionId, isListed, openDiscussion]);

    // the open discussion does not exist anymore on the server
    useEffect(() => {
        if (discussion.error?.code === 404 && discussionId) {
            remove(discussionId);
        }
    }, [discussion.error, discussionId, remove]);

    // a discussion listed before its title was known (opened before the list
    // existed) is named after its first question once loaded
    useEffect(() => {
        const first = discussion.data?.messages.find(
            ({ role }) => role === 'user',
        );
        if (discussion.data && first) {
            fill(discussion.data.discussionId, {
                title: discussionTitle(first.content),
                createdAt: new Date(first.createdAt).toISOString(),
            });
        }
    }, [discussion.data, fill]);

    // rejects when not deleted: the dialog says so
    const handleDelete = useCallback(
        async (id: string) => {
            await deleteAiSearchDiscussion(id);
            deletedIdsRef.current.add(id);
            // the open one too: no longer listed, a new discussion opens
            remove(id);
        },
        [remove],
    );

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
        const sentFrom = openCountRef.current;
        const result = await sendQuestion(question);
        if (!result) {
            // a question is already being sent
            return;
        }
        if ('error' in result) {
            // the error belongs to the discussion it was sent from
            if (openCountRef.current !== sentFrom) {
                return;
            }
            if (result.error === 'ai_search_discussion_full') {
                setRefusedFull(true);
            } else {
                setSendError(translate(result.error));
            }
            return;
        }
        if (deletedIdsRef.current.has(result.discussionId)) {
            return;
        }
        // a new discussion, or the one the API created for a discussion
        // deleted meanwhile (already listed for a follow-up question)
        add({
            id: result.discussionId,
            title: discussionTitle(question),
            createdAt: new Date().toISOString(),
        });
        // the visitor may have opened another discussion meanwhile
        if (openCountRef.current === sentFrom) {
            setDraft('');
            openDiscussion(result.discussionId);
            // the motion itself is left out by the CSS on a reduced motion
            if (!hasDiscussion) {
                setEntering(isFirstVisit ? 'discussion-and-nav' : 'discussion');
            }
        }
    };

    if (isConfigLoading) {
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

    const isOpening = !!discussionId && discussion.isLoading;
    const disabled = pending || isSending;
    const scopeText =
        config.description?.[locale] || translate('ai_search_greeting_hint');

    const documentationLink = config.documentationUrl ? (
        <Link
            href={config.documentationUrl}
            target="_blank"
            rel="noopener noreferrer"
        >
            {translate('ai_search_how_it_works')}
        </Link>
    ) : null;

    const withDiscussionsNav = (page?: ReactNode) => (
        <Box sx={discussionsLayout}>
            <AiSearchDiscussionsNav
                discussions={discussions}
                openId={discussionId}
                onNew={startNewDiscussion}
                onOpen={openDiscussion}
                onRename={rename}
                onDelete={handleDelete}
                onExport={exportDiscussion}
                onOpenMessage={openMessage}
                entering={entering === 'discussion-and-nav'}
            />
            {page}
        </Box>
    );

    // the discussions stay while the one opened loads: no flash, and the
    // keyboard stays on the row just chosen
    if (isOpening) {
        return withDiscussionsNav();
    }

    if (!hasDiscussion) {
        const emptyScreen = (
            <Box
                // leaves while its first question is on its way
                data-leaving={isSending || undefined}
                sx={isFirstVisit ? welcomeScreen : newDiscussionScreen}
            >
                {isFirstVisit ? (
                    <Typography variant="h3" component="h1" fontWeight="700">
                        {translate('ai_search_welcome_greeting')}
                    </Typography>
                ) : (
                    <Typography variant="h5" component="h1" fontWeight="500">
                        {translate('ai_search_greeting')}
                    </Typography>
                )}
                <Typography color="text.secondary">{scopeText}</Typography>
                <Box
                    className="ai-search-empty-input"
                    sx={{ width: '100%', textAlign: 'left' }}
                >
                    <AiSearchInput
                        placeholder={translate('ai_search_placeholder')}
                        disabled={disabled}
                        value={draft}
                        onChange={setDraft}
                        onSend={handleSend}
                        maxLength={config.maxQuestionLength}
                        inputRef={inputRef}
                    />
                    {sendError && (
                        <Alert severity="error" sx={{ marginTop: '16px' }}>
                            {sendError}
                        </Alert>
                    )}
                </Box>
                {documentationLink}
            </Box>
        );
        // no discussion yet: the welcome, without the column
        return isFirstVisit ? emptyScreen : withDiscussionsNav(emptyScreen);
    }

    return (
        <>
            {withDiscussionsNav(
                <Box
                    data-entering={entering ?? undefined}
                    onAnimationEnd={
                        entering
                            ? (event) => {
                                  // its own animation, not one of a message inside
                                  if (event.target === event.currentTarget) {
                                      setEntering(null);
                                  }
                              }
                            : undefined
                    }
                    sx={{
                        ...enteringMotion,
                        ...column,
                        // auto: the margins beside the columns of the discussions and
                        // of the resources narrow it instead of pushing it out
                        width: 'auto',
                        ...besideDiscussionsNav,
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
                        <Box sx={{ textAlign: 'right' }}>
                            {documentationLink}
                        </Box>
                    )}
                    <Box ref={listRef} sx={{ ...column, flexGrow: 1 }}>
                        <AiSearchMessageList
                            messages={messages}
                            animateMessageId={animateMessageId}
                            onTyped={endTyping}
                            highlightedMessageId={highlighted?.messageId}
                        />
                        {sendError && (
                            <Alert severity="error">{sendError}</Alert>
                        )}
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
                                {full ? (
                                    // no room for another question: the discussion
                                    // stays readable
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '16px',
                                            minHeight: '56px',
                                        }}
                                    >
                                        <Typography color="text.secondary">
                                            {translate(
                                                'ai_search_discussion_full_new',
                                            )}
                                        </Typography>
                                        <Button
                                            variant="contained"
                                            onClick={() => openDiscussion(null)}
                                            sx={{ flexShrink: 0 }}
                                        >
                                            {translate(
                                                'ai_search_new_discussion',
                                            )}
                                        </Button>
                                    </Box>
                                ) : (
                                    <AiSearchInput
                                        placeholder={translate(
                                            'ai_search_follow_up_placeholder',
                                        )}
                                        disabled={disabled}
                                        value={draft}
                                        onChange={setDraft}
                                        onSend={handleSend}
                                        maxLength={config.maxQuestionLength}
                                        inputRef={inputRef}
                                    />
                                )}
                            </Box>
                            {cited.length > 0 && (
                                // always at hand, however long the discussion
                                <Tooltip
                                    title={translate(
                                        'ai_search_see_all_resources',
                                    )}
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
                                            sx={{
                                                '& .MuiBadge-badge': {
                                                    // !important: the istex theme sets the text size
                                                    // of #content with an id selector
                                                    fontSize:
                                                        '0.625rem !important',
                                                    height: 16,
                                                    minWidth: 16,
                                                    padding: '0 4px',
                                                    transform: `scale(1) ${BADGE_OFFSET}`,
                                                },
                                                // keep mui's hidden state
                                                '& .MuiBadge-badge.MuiBadge-invisible':
                                                    {
                                                        transform: `scale(0) ${BADGE_OFFSET}`,
                                                    },
                                            }}
                                        >
                                            <LibraryBooksOutlinedIcon />
                                        </Badge>
                                    </IconButton>
                                </Tooltip>
                            )}
                        </Box>
                    </Box>
                </Box>,
            )}
            <GlobalStyles
                styles={(theme) => ({
                    [`::highlight(${HIGHLIGHT_NAME})`]: {
                        backgroundColor: alpha(theme.palette.primary.main, 0.2),
                    },
                    [`::highlight(${FOUND_HIGHLIGHT_NAME})`]: {
                        backgroundColor: alpha(theme.palette.primary.main, 0.3),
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
