import CloseIcon from '@mui/icons-material/Close';
import {
    Box,
    Button,
    CircularProgress,
    Dialog,
    IconButton,
    Stack,
    Typography,
    useMediaQuery,
    type Theme,
} from '@mui/material';
import { useId, type ReactNode } from 'react';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type FormDialogProps = {
    open: boolean;
    onClose(): void;
    title: string;
    children: ReactNode;
    onConfirm(): void;
    confirmLabel?: string;
    isConfirmDisabled?: boolean;
    // at the left of the footer, e.g. a deletion
    secondaryAction?: ReactNode;
    // the confirm is running: progress on it, and the dialog stays open
    isConfirming?: boolean;
};

// A dialog of the redesigned admin: a title with its close button, the
// content, then "Annuler" and the confirm button at the bottom
export const FormDialog = ({
    open,
    onClose,
    title,
    children,
    onConfirm,
    confirmLabel,
    isConfirmDisabled = false,
    secondaryAction,
    isConfirming = false,
}: FormDialogProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const isPhone = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down('sm'),
    );
    const handleClose = () => {
        if (!isConfirming) {
            onClose();
        }
    };
    return (
        <Dialog
            open={open}
            onClose={handleClose}
            fullScreen={isPhone}
            maxWidth="md"
            fullWidth
            aria-labelledby={titleId}
            PaperProps={{ sx: { borderRadius: { sm: 3 } } }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
            >
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ fontSize: 15, fontWeight: 600, flex: 1 }}
                >
                    {title}
                </Typography>
                <IconButton
                    onClick={handleClose}
                    disabled={isConfirming}
                    aria-label={translate('close')}
                    size="small"
                    sx={{
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <Box
                sx={{
                    p: 2,
                    display: 'grid',
                    gap: 2,
                    overflowY: 'auto',
                    flex: 1,
                }}
            >
                {children}
            </Box>
            <Stack
                direction="row"
                justifyContent="flex-end"
                gap={1}
                sx={{ px: 2, py: 1.25, borderTop: 1, borderColor: 'divider' }}
            >
                {secondaryAction && (
                    <Box sx={{ mr: 'auto' }}>{secondaryAction}</Box>
                )}
                <Button
                    variant="outlined"
                    onClick={handleClose}
                    disabled={isConfirming}
                >
                    {translate('cancel')}
                </Button>
                <Button
                    variant="contained"
                    onClick={onConfirm}
                    disabled={isConfirmDisabled || isConfirming}
                    startIcon={
                        isConfirming ? (
                            <CircularProgress size={16} color="inherit" />
                        ) : undefined
                    }
                >
                    {confirmLabel ?? translate('confirm')}
                </Button>
            </Stack>
        </Dialog>
    );
};
