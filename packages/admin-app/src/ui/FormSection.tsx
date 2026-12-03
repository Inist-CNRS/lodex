import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';

// A card holding the stacked sections of a form (enrichment, precomputed, config…)
export const FormSections = ({ children }: { children: ReactNode }) => (
    <Paper
        variant="outlined"
        sx={{
            borderRadius: 2.5,
            backgroundColor: 'background.default',
            '& > section + section': {
                borderTop: 1,
                borderColor: 'divider',
            },
        }}
    >
        {children}
    </Paper>
);

type FormSectionProps = {
    title: string;
    icon?: ReactNode;
    // a required value of the section is still empty
    incomplete?: boolean;
    children: ReactNode;
};

export const FormSection = ({
    title,
    icon,
    incomplete = false,
    children,
}: FormSectionProps) => {
    const { translate } = useTranslate();
    const titleId = useId();
    return (
        <Box
            component="section"
            aria-labelledby={titleId}
            sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2 }}
        >
            <Stack direction="row" alignItems="center" gap={1} mb={1.5}>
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
                    component="h3"
                    sx={{ fontSize: 14, fontWeight: 500 }}
                >
                    {title}
                </Typography>
                {incomplete && (
                    <Chip
                        size="small"
                        color="warning"
                        variant="outlined"
                        label={translate('to_fill_in')}
                    />
                )}
            </Stack>
            <Stack gap={1.5}>{children}</Stack>
        </Box>
    );
};
