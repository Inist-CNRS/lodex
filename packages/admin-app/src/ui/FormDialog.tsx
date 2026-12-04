import CloseIcon from '@mui/icons-material/Close';
import {
    Box,
    Button,
    Dialog,
    IconButton,
    Stack,
    Typography,
    useMediaQuery,
    type ButtonProps,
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
    // e.g. a warning sign before the title of a destructive action
    icon?: ReactNode;
    maxWidth?: 'sm' | 'md';
    // a notice only needs its confirm button
    hideCancel?: boolean;
    // e.g. the color, className or startIcon of the buttons
    confirmProps?: ButtonProps;
    cancelProps?: ButtonProps;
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
    icon,
    maxWidth = 'md',
    hideCancel = false,
    confirmProps,
    cancelProps,
}: FormDialogProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const isPhone = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down('sm'),
    );
    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullScreen={isPhone}
            maxWidth={maxWidth}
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
                {icon}
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ fontSize: 15, fontWeight: 600, flex: 1 }}
                >
                    {title}
                </Typography>
                <IconButton
                    onClick={onClose}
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
                    // the rows keep their height on a full screen phone
                    alignContent: 'start',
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
                {!hideCancel && (
                    <Button
                        variant="outlined"
                        onClick={onClose}
                        {...cancelProps}
                    >
                        {translate('cancel')}
                    </Button>
                )}
                <Button
                    variant="contained"
                    onClick={onConfirm}
                    disabled={isConfirmDisabled}
                    {...confirmProps}
                >
                    {confirmLabel ?? translate('confirm')}
                </Button>
            </Stack>
        </Dialog>
    );
};
