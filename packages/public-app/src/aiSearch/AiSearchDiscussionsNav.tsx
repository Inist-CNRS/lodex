import { memo, useId, useState, type FormEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    ButtonBase,
    Collapse,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    Menu,
    MenuItem,
    TextField,
    Typography,
    useMediaQuery,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import CancelButton from '@lodex/frontend-common/components/CancelButton';
import type { StoredDiscussion } from './aiSearchStorage';
import {
    DISCUSSIONS_NAV_WIDTH,
    MOTION,
    NAV_BESIDE_DISCUSSION_QUERY,
} from './aiSearchLayout';
import { NAV_BAR_HEIGHT } from '../menu/navBarLayout';
import { AiSearchDiscussionSearchDialog } from './AiSearchDiscussionSearchDialog';
import { MAX_TITLE_LENGTH, normalizeTitle } from './discussionTitle';

type AiSearchDiscussionsNavProps = {
    discussions: StoredDiscussion[];
    openId: string | null;
    onNew(): void;
    onOpen(id: string): void;
    // called with a normalized title only
    onRename(id: string, title: string): void;
    // rejects when the discussion could not be deleted
    onDelete(id: string): Promise<void>;
    // says itself when the discussion could not be exported
    onExport(discussion: StoredDiscussion): void;
    // a message found by the search of the discussions
    onOpenMessage(
        discussionId: string,
        messageId: string,
        words: string[],
    ): void;
    // comes in with the first discussion of a first visit
    entering?: boolean;
};

const RenameDialog = ({
    discussion,
    onClose,
    onRename,
}: {
    discussion: StoredDiscussion;
    onClose(): void;
    onRename(id: string, title: string): void;
}) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const formId = useId();
    const [value, setValue] = useState(discussion.title);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        const title = normalizeTitle(value);
        // a blank name keeps the previous one
        if (title) {
            onRename(discussion.id, title);
        }
        onClose();
    };

    return (
        <Dialog
            open
            onClose={onClose}
            aria-labelledby={titleId}
            fullWidth
            maxWidth="xs"
        >
            <DialogTitle id={titleId}>
                {translate('ai_search_rename_title')}
            </DialogTitle>
            <DialogContent>
                {/* the buttons stay out of the form: the Istex theme styles the direct children of the dialog */}
                <form id={formId} onSubmit={handleSubmit}>
                    <TextField
                        autoFocus
                        fullWidth
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        inputProps={{
                            maxLength: MAX_TITLE_LENGTH,
                            'aria-labelledby': titleId,
                        }}
                        sx={{ marginTop: '8px' }}
                    />
                </form>
            </DialogContent>
            <DialogActions>
                <CancelButton onClick={onClose}>
                    {translate('cancel')}
                </CancelButton>
                <Button type="submit" form={formId} variant="contained">
                    {translate('save')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

const DeleteDialog = ({
    discussion,
    onClose,
    onDelete,
}: {
    discussion: StoredDiscussion;
    onClose(): void;
    onDelete(id: string): Promise<void>;
}) => {
    const { translate } = useTranslate();
    const [state, setState] = useState<'idle' | 'deleting' | 'failed'>('idle');

    const handleDelete = async () => {
        setState('deleting');
        try {
            await onDelete(discussion.id);
            onClose();
        } catch {
            setState('failed');
        }
    };

    return (
        <ConfirmPopup
            isOpen
            title={translate('ai_search_delete_title')}
            description={
                <>
                    {translate('ai_search_delete_text')}
                    {state === 'failed' && (
                        <Alert severity="error" sx={{ marginTop: '16px' }}>
                            {translate('ai_search_delete_error')}
                        </Alert>
                    )}
                </>
            }
            cancelLabel={translate('cancel')}
            confirmLabel={translate('delete')}
            onConfirm={handleDelete}
            // not while deleting: its failure would never be shown
            onCancel={state === 'deleting' ? () => {} : onClose}
            isLoading={state === 'deleting'}
        />
    );
};

const NavContent = ({
    onSearch,
    discussions,
    openId,
    onNew,
    onOpen,
    onRename,
    onDelete,
    onExport,
}: AiSearchDiscussionsNavProps & { onSearch(): void }) => {
    const { translate } = useTranslate();
    const listId = useId();
    const [expanded, setExpanded] = useState(true);
    const [actions, setActions] = useState<{
        anchor: HTMLElement;
        discussion: StoredDiscussion;
    } | null>(null);
    const [dialog, setDialog] = useState<{
        kind: 'rename' | 'delete';
        discussion: StoredDiscussion;
    } | null>(null);

    const exportDiscussion = () => {
        if (actions) {
            onExport(actions.discussion);
        }
        setActions(null);
    };

    const openDialog = (kind: 'rename' | 'delete') => {
        if (actions) {
            setDialog({ kind, discussion: actions.discussion });
        }
        setActions(null);
    };

    const count = translate('ai_search_discussions', {
        smart_count: discussions.length,
    });

    return (
        <Box sx={{ padding: '24px 16px' }}>
            {/* one under the other, as wide as the column, label on the left */}
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    '& > .MuiButton-root': { justifyContent: 'flex-start' },
                }}
            >
                <Button
                    startIcon={<AddIcon />}
                    onClick={onNew}
                    color="inherit"
                    sx={{ textTransform: 'none', fontSize: '1rem' }}
                >
                    {translate('ai_search_new_discussion')}
                </Button>
                {discussions.length > 0 && (
                    <Button
                        startIcon={<SearchIcon />}
                        onClick={onSearch}
                        color="inherit"
                        sx={{ textTransform: 'none', fontSize: '1rem' }}
                    >
                        {translate('ai_search_search')}
                    </Button>
                )}
            </Box>
            {discussions.length > 0 && (
                <Box sx={{ marginTop: '24px' }}>
                    <ButtonBase
                        onClick={() => setExpanded(!expanded)}
                        aria-expanded={expanded}
                        aria-controls={listId}
                        sx={{
                            width: '100%',
                            justifyContent: 'space-between',
                            padding: '8px',
                            borderRadius: '4px',
                        }}
                    >
                        <Typography component="span" fontWeight="bold">
                            {count}
                        </Typography>
                        {expanded ? (
                            <ExpandLessIcon aria-hidden />
                        ) : (
                            <ExpandMoreIcon aria-hidden />
                        )}
                    </ButtonBase>
                    <Collapse in={expanded}>
                        <List id={listId} dense disablePadding>
                            {discussions.map((discussion) => {
                                const title =
                                    discussion.title ||
                                    translate('ai_search_untitled_discussion');
                                const open = discussion.id === openId;
                                return (
                                    <ListItem
                                        key={discussion.id}
                                        disablePadding
                                        secondaryAction={
                                            <IconButton
                                                edge="end"
                                                size="small"
                                                aria-label={translate(
                                                    'ai_search_discussion_actions',
                                                )}
                                                aria-haspopup="menu"
                                                onClick={(event) =>
                                                    setActions({
                                                        anchor: event.currentTarget,
                                                        discussion,
                                                    })
                                                }
                                            >
                                                <MoreVertIcon fontSize="small" />
                                            </IconButton>
                                        }
                                    >
                                        <ListItemButton
                                            selected={open}
                                            aria-current={
                                                open ? 'page' : undefined
                                            }
                                            onClick={() =>
                                                onOpen(discussion.id)
                                            }
                                            sx={{ borderRadius: '4px' }}
                                        >
                                            <ListItemText
                                                primary={title}
                                                primaryTypographyProps={{
                                                    noWrap: true,
                                                }}
                                            />
                                        </ListItemButton>
                                    </ListItem>
                                );
                            })}
                        </List>
                    </Collapse>
                </Box>
            )}
            <Menu
                anchorEl={actions?.anchor}
                open={!!actions}
                onClose={() => setActions(null)}
            >
                <MenuItem onClick={() => openDialog('rename')}>
                    {translate('ai_search_rename')}
                </MenuItem>
                <MenuItem onClick={exportDiscussion}>
                    {translate('ai_search_export_discussion')}
                </MenuItem>
                <MenuItem onClick={() => openDialog('delete')}>
                    {translate('delete')}
                </MenuItem>
            </Menu>
            {dialog?.kind === 'rename' && (
                <RenameDialog
                    discussion={dialog.discussion}
                    onClose={() => setDialog(null)}
                    onRename={onRename}
                />
            )}
            {dialog?.kind === 'delete' && (
                <DeleteDialog
                    discussion={dialog.discussion}
                    onClose={() => setDialog(null)}
                    onDelete={onDelete}
                />
            )}
        </Box>
    );
};

/**
 * The visitor's discussions: a column on the left of a wide screen, a drawer
 * on a narrow one. Memoized: the page re-renders on each keystroke and each
 * poll of the open discussion.
 */
export const AiSearchDiscussionsNav = memo(function AiSearchDiscussionsNav(
    props: AiSearchDiscussionsNavProps,
) {
    const { translate } = useTranslate();
    const wide = useMediaQuery(NAV_BESIDE_DISCUSSION_QUERY);
    const [drawerOpen, setDrawerOpen] = useState(false);
    // here, not in NavContent: the drawer unmounts its content when closed
    const [searchOpen, setSearchOpen] = useState(false);

    const close = () => setDrawerOpen(false);
    const navigation = wide ? (
        <Box
            component="nav"
            aria-label={translate('ai_search_discussions_nav')}
            data-entering-nav={props.entering || undefined}
            // sticky, not fixed: it starts below the header of the theme,
            // if any, and stays in view once the page scrolls
            sx={{
                '@keyframes ai-search-nav-enter': {
                    from: {
                        opacity: 0,
                        transform: 'translateX(-16px)',
                    },
                },
                '@media (prefers-reduced-motion: no-preference)': {
                    '&[data-entering-nav]': {
                        animation: `ai-search-nav-enter ${MOTION}`,
                    },
                },
                position: 'sticky',
                top: 0,
                alignSelf: 'flex-start',
                flexShrink: 0,
                height: `calc(100vh - ${NAV_BAR_HEIGHT}px)`,
                width: `${DISCUSSIONS_NAV_WIDTH}px`,
                overflowY: 'auto',
                borderRight: 1,
                borderColor: 'divider',
                bgcolor: 'background.paper',
            }}
        >
            <NavContent {...props} onSearch={() => setSearchOpen(true)} />
        </Box>
    ) : (
        <>
            <IconButton
                aria-label={translate('ai_search_discussions_open')}
                onClick={() => setDrawerOpen(true)}
                // sticky, not fixed: below the header of the theme, if any
                sx={{
                    position: 'sticky',
                    top: '4px',
                    alignSelf: 'flex-start',
                    margin: '4px 0 12px 4px',
                    zIndex: 1,
                    // over the discussion scrolling beneath it
                    bgcolor: 'background.paper',
                    '&:hover': { bgcolor: 'background.paper' },
                }}
            >
                <MenuIcon />
            </IconButton>
            <Drawer anchor="left" open={drawerOpen} onClose={close}>
                <Box
                    component="nav"
                    aria-label={translate('ai_search_discussions_nav')}
                    sx={{ width: `${DISCUSSIONS_NAV_WIDTH}px` }}
                >
                    <NavContent
                        {...props}
                        onSearch={() => {
                            close();
                            setSearchOpen(true);
                        }}
                        onNew={() => {
                            close();
                            props.onNew();
                        }}
                        onOpen={(id) => {
                            close();
                            props.onOpen(id);
                        }}
                    />
                </Box>
            </Drawer>
        </>
    );

    return (
        <>
            {navigation}
            <AiSearchDiscussionSearchDialog
                open={searchOpen}
                discussions={props.discussions}
                onClose={() => setSearchOpen(false)}
                onSelect={props.onOpenMessage}
            />
        </>
    );
});
