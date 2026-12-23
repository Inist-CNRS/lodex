import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
    alpha,
    Box,
    type BoxProps,
    Button,
    ButtonBase,
    ClickAwayListener,
    Collapse,
    Stack,
    Typography,
} from '@mui/material';
import type { Action, Location } from 'history';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useHistory } from 'react-router';
import { LeaveConfirmDialog } from './LeaveConfirmDialog';
import { APPBAR_HEIGHT } from './layout';

// as tall as the window, so that the dock stays at the bottom
const pageWithDockSx = {
    display: 'flex',
    flexDirection: 'column',
    minHeight: {
        xs: `calc(100vh - ${APPBAR_HEIGHT + 12}px)`,
        md: `calc(100vh - ${APPBAR_HEIGHT + 24}px)`,
    },
};

// A form whose action dock stays at the bottom of the page. Its errors are
// shown by the fields, not by the browser (noValidate)
export const FormPage = ({
    dock,
    children,
    fillHeight = false,
    ...props
}: BoxProps<'form'> & {
    dock: ReactNode;
    // the content takes the height left above the dock, not a blank space
    fillHeight?: boolean;
}) => (
    <Box component="form" noValidate {...props} sx={pageWithDockSx}>
        {children}
        <Box sx={{ flex: fillHeight ? 'none' : 1, minHeight: 16 }} />
        {dock}
    </Box>
);

// A page, not a form, whose dock stays at the bottom
export const DockPage = ({
    dock,
    children,
}: {
    dock: ReactNode;
    children: ReactNode;
}) => (
    <Box sx={pageWithDockSx}>
        {children}
        <Box sx={{ flex: 1, minHeight: 16 }} />
        {dock}
    </Box>
);

type DockPreview = {
    title: string;
    // shown next to the title, also when the preview is closed
    summary?: ReactNode;
    content: ReactNode;
    defaultOpen?: boolean;
};

type ActionDockProps = {
    isDirty?: boolean;
    // none: a dock without save actions, e.g. for a preview only
    onCancel?(): void;
    // none: Save is the submit button of the form around the dock
    onSave?(): void;
    isSaveDisabled?: boolean;
    // while saving: a reset would not stop the save
    isCancelDisabled?: boolean;
    // left of the bar, e.g. a delete button
    start?: ReactNode;
    // replaces the save buttons while nothing changed, e.g. a close button
    idleAction?: ReactNode;
    preview?: DockPreview;
    // asks before leaving the page while there are unsaved changes; off while
    // saving, as a save may itself leave the page
    shouldConfirmLeave?: boolean;
};

// Asks before leaving with unsaved changes: in the app, in a dialog of its own;
// on a reload or a closed tab, the browser only allows its own dialog
const LeaveGuard = ({ when }: { when: boolean }) => {
    const history = useHistory();
    // where the user wanted to go, while the dialog asks
    const [pending, setPending] = useState<{
        location: Location;
        action: Action;
    } | null>(null);
    // counted up once the user left: guards again if the page stays
    const [leaveCount, setLeaveCount] = useState(0);
    const unblockRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (!when) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        const unblock = history.block((location, action) => {
            setPending({ location, action });
            return false;
        });
        unblockRef.current = unblock;
        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            unblock();
            unblockRef.current = null;
        };
    }, [when, history, leaveCount]);

    const handleLeave = () => {
        if (!pending) return;
        unblockRef.current?.();
        unblockRef.current = null;
        setPending(null);
        if (pending.action === 'REPLACE') {
            history.replace(pending.location);
        } else {
            history.push(pending.location);
        }
        setLeaveCount((count) => count + 1);
    };

    return (
        <LeaveConfirmDialog
            isOpen={!!pending}
            onStay={() => setPending(null)}
            onLeave={handleLeave}
        />
    );
};

// Bar sticking to the bottom of a form: an optional collapsible preview, and the
// save actions
export const ActionDock = ({
    isDirty = false,
    onCancel,
    onSave,
    isSaveDisabled = false,
    isCancelDisabled = false,
    start,
    idleAction,
    preview,
    shouldConfirmLeave = false,
}: ActionDockProps) => {
    const { translate } = useTranslate();
    const [isPreviewOpen, setIsPreviewOpen] = useState(
        preview?.defaultOpen ?? false,
    );
    const previewId = useId();

    return (
        // a click on the page closes the preview; portals of the dock
        // (menus, dialogs) count as inside
        <ClickAwayListener
            onClickAway={() => isPreviewOpen && setIsPreviewOpen(false)}
        >
            <Box
                sx={{
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 3,
                    // as wide as the main column, whose padding it cancels
                    mx: { xs: -1.5, md: -3 },
                    // white over the grey page, raised further when open
                    backgroundColor: 'common.white',
                    borderTop: 1,
                    borderColor: isPreviewOpen ? 'grey.400' : 'divider',
                    boxShadow: isPreviewOpen
                        ? '0 -12px 32px rgba(0,0,0,.14)'
                        : '0 -4px 14px rgba(0,0,0,.08)',
                    transition: 'box-shadow .2s, border-color .2s',
                }}
            >
                <LeaveGuard when={shouldConfirmLeave} />
                {preview && (
                    <Collapse in={isPreviewOpen}>
                        <Box
                            id={previewId}
                            sx={{
                                px: 2,
                                py: 1.5,
                                // all the values in most windows; past that, a
                                // scroll that does not move the page behind
                                maxHeight: '55vh',
                                overflow: 'auto',
                                overscrollBehavior: 'contain',
                                borderBottom: 1,
                                borderColor: 'divider',
                            }}
                        >
                            {preview.content}
                        </Box>
                    </Collapse>
                )}
                <Stack
                    direction="row"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                    sx={{
                        px: 2,
                        py: 1,
                        // as high with only "No changes" as with the save
                        // buttons (36.5px): the bar does not grow on a change
                        minHeight: 'calc(36.5px + 16px)',
                        boxSizing: 'border-box',
                    }}
                >
                    {start}
                    {preview && (
                        <ButtonBase
                            onClick={() => setIsPreviewOpen((open) => !open)}
                            aria-expanded={isPreviewOpen}
                            aria-controls={previewId}
                            // framed and tinted: seen at once, not mistaken
                            // for a mere label of the bar
                            sx={{
                                gap: 1,
                                px: 1.25,
                                py: 0.5,
                                borderRadius: '6px',
                                border: 1,
                                borderColor: 'primary.main',
                                color: 'primary.dark',
                                backgroundColor: (theme) =>
                                    alpha(theme.palette.primary.main, 0.08),
                                '&:hover': {
                                    backgroundColor: (theme) =>
                                        alpha(theme.palette.primary.main, 0.16),
                                },
                            }}
                        >
                            {isPreviewOpen ? (
                                <ExpandMoreIcon />
                            ) : (
                                <ExpandLessIcon />
                            )}
                            <Typography sx={{ fontWeight: 500, fontSize: 14 }}>
                                {preview.title}
                            </Typography>
                        </ButtonBase>
                    )}
                    {preview?.summary && (
                        // shrinks with the window instead of wrapping the bar
                        <Box
                            sx={{
                                flex: '1 1 0',
                                minWidth: 0,
                                overflow: 'hidden',
                            }}
                        >
                            {preview.summary}
                        </Box>
                    )}
                    <Box sx={{ flex: 1 }} />
                    {!onCancel ? null : isDirty ? (
                        // no warning here: the changes are not an error, a
                        // confirmation shows when leaving without saving
                        <>
                            <Button
                                variant="outlined"
                                onClick={onCancel}
                                disabled={isCancelDisabled}
                            >
                                {translate('cancel')}
                            </Button>
                            <Button
                                variant="contained"
                                // for the E2E tests
                                className="btn-save"
                                type={onSave ? 'button' : 'submit'}
                                onClick={onSave}
                                disabled={isSaveDisabled}
                            >
                                {translate('save')}
                            </Button>
                        </>
                    ) : (
                        <>
                            <Typography
                                sx={{ fontSize: 13, color: 'text.secondary' }}
                            >
                                {translate('no_changes')}
                            </Typography>
                            {idleAction}
                        </>
                    )}
                </Stack>
            </Box>
        </ClickAwayListener>
    );
};
