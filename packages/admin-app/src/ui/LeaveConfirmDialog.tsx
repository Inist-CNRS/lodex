import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { alpha, Box, Button, Dialog, Stack, Typography } from '@mui/material';
import { useId } from 'react';

type LeaveConfirmDialogProps = {
    isOpen: boolean;
    // stays on the page, with its changes
    onStay(): void;
    // leaves the page, losing the changes
    onLeave(): void;
};

// Asks whether to leave a page whose changes are not saved
export const LeaveConfirmDialog = ({
    isOpen,
    onStay,
    onLeave,
}: LeaveConfirmDialogProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    const descriptionId = useId();
    return (
        <Dialog
            open={isOpen}
            onClose={onStay}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            maxWidth="xs"
            fullWidth
            PaperProps={{ sx: { borderRadius: 3, p: 3 } }}
        >
            <Stack alignItems="center" textAlign="center" gap={1.5}>
                <Box
                    aria-hidden
                    sx={{
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        display: 'grid',
                        placeItems: 'center',
                        color: 'warning.main',
                        backgroundColor: (theme) =>
                            alpha(theme.palette.warning.main, 0.12),
                    }}
                >
                    <WarningAmberIcon />
                </Box>
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ fontSize: 18, fontWeight: 600 }}
                >
                    {translate('leave_unsaved_title')}
                </Typography>
                <Typography
                    id={descriptionId}
                    sx={{ fontSize: 14, color: 'text.secondary' }}
                >
                    {translate('leave_unsaved_description')}
                </Typography>
            </Stack>
            <Stack
                direction={{ xs: 'column-reverse', sm: 'row' }}
                gap={1}
                sx={{ mt: 3 }}
            >
                <Button
                    variant="outlined"
                    color="inherit"
                    fullWidth
                    autoFocus
                    onClick={onStay}
                    sx={{ borderColor: 'divider' }}
                >
                    {translate('leave_unsaved_stay')}
                </Button>
                <Button
                    variant="contained"
                    color="error"
                    fullWidth
                    disableElevation
                    onClick={onLeave}
                >
                    {translate('leave_unsaved_leave')}
                </Button>
            </Stack>
        </Dialog>
    );
};
