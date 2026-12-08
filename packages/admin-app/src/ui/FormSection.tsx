import { Box, Paper, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';
import { HelpTip } from './HelpTip';

// Fields of the redesign: the label above a compact input, not inside its border
export const stackedFieldsSx = {
    '& .MuiInputLabel-root': {
        position: 'static',
        transform: 'none',
        maxWidth: 'none',
        mb: 0.625,
        fontSize: 14,
        lineHeight: 1.4,
        color: 'text.secondary',
    },
    '& .MuiInputLabel-root.Mui-focused': { color: 'text.secondary' },
    '& .MuiInputLabel-root.Mui-error': { color: 'error.main' },
    // an input waiting for another one must look it
    '& .MuiInputLabel-root.Mui-disabled': { color: 'text.disabled' },
    '& .MuiOutlinedInput-root.Mui-disabled': {
        backgroundColor: 'action.hover',
    },
    '& .MuiOutlinedInput-root': {
        fontSize: 16,
        borderRadius: 1.5,
        backgroundColor: 'common.white',
    },
    '& .MuiOutlinedInput-notchedOutline': { top: 0, borderColor: 'divider' },
    '& .MuiOutlinedInput-notchedOutline legend': { display: 'none' },
    '& .Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1 },
    '& .MuiOutlinedInput-input': { height: 'auto', py: '9px', px: '12px' },
    // a textarea: the padding of a single line input, not its own on top of it
    '& .MuiOutlinedInput-root.MuiInputBase-multiline': { p: 0 },
    '& .MuiAutocomplete-root .MuiOutlinedInput-root': {
        py: '2px',
        pl: '3px',
    },
    '& .MuiAutocomplete-root .MuiOutlinedInput-root .MuiAutocomplete-input': {
        py: '5px',
        px: '6px',
    },
    '& .MuiFormHelperText-root': { mx: 0, fontSize: 13 },
    // switches, checkboxes and radios read as the inputs, their group as a label
    '& .MuiFormControlLabel-label': { fontSize: 16 },
    '& .MuiFormLabel-root:not(.MuiInputLabel-root)': {
        mb: 0.5,
        fontSize: 14,
        color: 'text.secondary',
    },
    // the headings of the format settings ("Couleur"…)
    '& .MuiTypography-h3': { fontSize: 16, fontWeight: 500 },
};

// The frame of the cards of the redesign, on the white page
export const sectionCardSx = {
    borderRadius: 2.5,
    backgroundColor: 'common.white',
};

// A card holding the stacked sections of a form (enrichment, precomputed, config…)
export const FormSections = ({ children }: { children: ReactNode }) => (
    <Paper
        variant="outlined"
        sx={{
            ...sectionCardSx,
            ...stackedFieldsSx,
        }}
    >
        {children}
    </Paper>
);

type FormSectionProps = {
    // of the title, for a control labelled by it
    titleId?: string;
    title: ReactNode;
    // what the section is for, in a "?" beside the title
    description?: ReactNode;
    icon?: ReactNode;
    // a required value of the section is still empty
    children: ReactNode;
};

export const FormSection = ({
    titleId: givenTitleId,
    title,
    description,
    icon,
    children,
}: FormSectionProps) => {
    const generatedTitleId = useId();
    const titleId = givenTitleId ?? generatedTitleId;
    return (
        <Box
            component="section"
            aria-labelledby={titleId}
            // sections of a card are told apart by space, not lines
            sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2.5 }}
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
                        fontSize: 18,
                        fontWeight: 600,
                        color: 'text.primary',
                    }}
                >
                    {title}
                </Typography>
                {description && <HelpTip>{description}</HelpTip>}
            </Stack>
            <Stack gap={1.5}>{children}</Stack>
        </Box>
    );
};
