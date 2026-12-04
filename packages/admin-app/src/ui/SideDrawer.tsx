import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import CloseIcon from '@mui/icons-material/Close';
import { Box, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';

type SideDrawerProps = {
    open: boolean;
    onClose(): void;
    title: ReactNode;
    // before the title, as in the sidebar
    icon?: ReactNode;
    children: ReactNode;
    // bottom right, e.g. cancel and save
    actions?: ReactNode;
};

// Panel opening on the right, full width on phones (quick edit of a cell…)
export const SideDrawer = ({
    open,
    onClose,
    title,
    icon,
    children,
    actions,
}: SideDrawerProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={onClose}
            PaperProps={{
                role: 'dialog',
                'aria-labelledby': titleId,
                sx: {
                    width: { xs: '100%', md: '45%' },
                    minWidth: { md: 320 },
                    p: 2,
                    gap: 1.5,
                    display: 'flex',
                    flexDirection: 'column',
                },
            }}
        >
            <Stack direction="row" alignItems="flex-start" gap={1}>
                {icon && (
                    <Box
                        aria-hidden
                        sx={{ display: 'flex', color: 'primary.dark' }}
                    >
                        {icon}
                    </Box>
                )}
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ flex: 1, fontSize: 14, overflowWrap: 'anywhere' }}
                >
                    {title}
                </Typography>
                <IconButton
                    onClick={onClose}
                    aria-label={translate('close')}
                    size="small"
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                {children}
            </Box>
            {actions && (
                <Stack direction="row" justifyContent="flex-end" gap={1}>
                    {actions}
                </Stack>
            )}
        </Drawer>
    );
};
