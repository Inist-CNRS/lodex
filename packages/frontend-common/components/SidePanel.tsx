import { useId, type ReactNode, type Ref } from 'react';
import {
    Box,
    Drawer,
    IconButton,
    Typography,
    type PaperProps,
    type SxProps,
    type Theme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export type SidePanelProps = {
    open: boolean;
    onClose(): void;
    title?: ReactNode;
    // the line under the title
    count?: ReactNode;
    // px, capped at 100vw
    width: number;
    variant: 'modal' | 'persistent';
    closeLabel: string;
    closeButtonRef?: Ref<HTMLButtonElement>;
    // merged into the drawer's paper (sx after the defaults): ref, id, onKeyDown, height…
    PaperProps?: Partial<PaperProps> & { ref?: Ref<HTMLDivElement> };
    // the drawer root
    sx?: SxProps<Theme>;
    // merged after the body defaults
    bodySx?: SxProps<Theme>;
    children: ReactNode;
};

const toArray = (sx?: SxProps<Theme>) =>
    sx === undefined ? [] : Array.isArray(sx) ? sx : [sx];

// a title or a count with nothing to show takes no line
const isShown = (node: ReactNode) =>
    node != null && node !== false && node !== '';

export const SidePanel = ({
    open,
    onClose,
    title,
    count,
    width,
    variant,
    closeLabel,
    closeButtonRef,
    PaperProps: paperProps,
    sx,
    bodySx,
    children,
}: SidePanelProps) => {
    const titleId = useId();
    const { sx: paperSx, ...otherPaperProps } = paperProps ?? {};
    const hasTitle = isShown(title);
    const labelProps = hasTitle ? { 'aria-labelledby': titleId } : {};
    const isModal = variant === 'modal';

    const content = (
        <>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '16px 24px',
                    borderBottom: 1,
                    borderColor: 'divider',
                }}
            >
                <div>
                    {hasTitle && (
                        <Typography variant="h6" component="h2" id={titleId}>
                            {title}
                        </Typography>
                    )}
                    {isShown(count) && (
                        <Typography variant="body2" color="text.secondary">
                            {count}
                        </Typography>
                    )}
                </div>
                <IconButton
                    ref={closeButtonRef}
                    aria-label={closeLabel}
                    onClick={onClose}
                >
                    <CloseIcon />
                </IconButton>
            </Box>
            <Box
                sx={[
                    {
                        flex: 1,
                        minHeight: 0,
                        overflowY: 'auto',
                        padding: '16px',
                        // the white cards on grey, as in the charts side panel
                        backgroundColor: 'var(--neutral-dark-very-light)',
                    },
                    ...toArray(bodySx),
                ]}
            >
                {children}
            </Box>
        </>
    );

    return (
        <Drawer
            anchor="right"
            variant={isModal ? 'temporary' : 'persistent'}
            open={open}
            onClose={onClose}
            sx={sx}
            PaperProps={{
                ...otherPaperProps,
                // after the spread: the variant decides the role
                ...(isModal ? {} : { role: 'region', ...labelProps }),
                sx: [
                    {
                        display: 'flex',
                        flexDirection: 'column',
                        width,
                        maxWidth: '100vw',
                    },
                    ...toArray(paperSx),
                ],
            }}
        >
            {/* only divs directly in the paper: the istex theme paints the others blue */}
            {isModal ? (
                // the dialog role on a wrapper, not the paper: the themes style .MuiPaper-root[role='dialog']
                <Box
                    role="dialog"
                    aria-modal="true"
                    {...labelProps}
                    sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    {content}
                </Box>
            ) : (
                content
            )}
        </Drawer>
    );
};
