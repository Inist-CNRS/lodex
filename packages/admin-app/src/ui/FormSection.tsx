import { Box, Paper, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';

// Fields of the redesign: the label above a compact input, not inside its border
const stackedFieldsSx = {
    '& .MuiInputLabel-root': {
        position: 'static',
        transform: 'none',
        maxWidth: 'none',
        mb: 0.625,
        fontSize: 12,
        lineHeight: 1.4,
        color: 'text.secondary',
    },
    '& .MuiInputLabel-root.Mui-focused': { color: 'text.secondary' },
    '& .MuiInputLabel-root.Mui-error': { color: 'error.main' },
    '& .MuiOutlinedInput-root': {
        fontSize: 13,
        borderRadius: 1.5,
        backgroundColor: 'common.white',
    },
    '& .MuiOutlinedInput-notchedOutline': { top: 0, borderColor: 'divider' },
    '& .MuiOutlinedInput-notchedOutline legend': { display: 'none' },
    '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1 },
    '& .MuiOutlinedInput-input': { height: 'auto', py: '7px', px: '9px' },
    '& .MuiAutocomplete-root .MuiOutlinedInput-root': {
        py: '2px',
        pl: '3px',
    },
    '& .MuiAutocomplete-root .MuiOutlinedInput-root .MuiAutocomplete-input': {
        py: '5px',
        px: '6px',
    },
    '& .MuiFormHelperText-root': { mx: 0, fontSize: 11.5 },
};

// A card holding the stacked sections of a form (enrichment, precomputed, config…)
export const FormSections = ({ children }: { children: ReactNode }) => (
    <Paper
        variant="outlined"
        sx={{
            borderRadius: 2.5,
            backgroundColor: 'common.white',
            '& > section + section': {
                borderTop: 1,
                borderColor: 'divider',
            },
            ...stackedFieldsSx,
        }}
    >
        {children}
    </Paper>
);

type FormSectionProps = {
    title: string;
    icon?: ReactNode;
    // a required value of the section is still empty
    children: ReactNode;
};

export const FormSection = ({ title, icon, children }: FormSectionProps) => {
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
                    sx={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'text.primary',
                    }}
                >
                    {title}
                </Typography>
            </Stack>
            <Stack gap={1.5}>{children}</Stack>
        </Box>
    );
};
