import { Box, Paper, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';
import { HelpTip } from './HelpTip';

const LABEL_FONT_SIZE = 14;
const LABEL_LINE_HEIGHT = 1.4;
const LABEL_MARGIN_BOTTOM = 5;

// The height of the label above an input, with its margin: what a button
// beside the input must leave above it to line up with the input
export const stackedLabelOffset = `${LABEL_FONT_SIZE * LABEL_LINE_HEIGHT + LABEL_MARGIN_BOTTOM}px`;

// Fields of the redesign: the label above a compact input, not inside its border
export const stackedFieldsSx = {
    '& .MuiInputLabel-root': {
        position: 'static',
        transform: 'none',
        maxWidth: 'none',
        mb: `${LABEL_MARGIN_BOTTOM}px`,
        fontSize: LABEL_FONT_SIZE,
        lineHeight: LABEL_LINE_HEIGHT,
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
        // as high as a text input next to it; chips may grow it
        minHeight: 41,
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

// short values do not need inputs as wide as the page
const narrowFieldsSx = {
    '& .MuiFormControl-root, & .MuiAutocomplete-root': { maxWidth: 640 },
};

// A card holding the stacked sections of a form (enrichment, precomputed, config…)
export const FormSections = ({
    isNarrow = false,
    aside,
    children,
}: {
    // inputs capped to a readable width
    isNarrow?: boolean;
    // a card on the right of the form, e.g. a preview of the values
    aside?: ReactNode;
    children: ReactNode;
}) => {
    const form = (
        <Paper
            variant="outlined"
            sx={{
                ...sectionCardSx,
                ...stackedFieldsSx,
                ...(isNarrow ? narrowFieldsSx : {}),
                minWidth: 0,
            }}
        >
            {children}
        </Paper>
    );
    if (!aside) {
        return form;
    }
    return (
        <Box
            sx={{
                display: 'grid',
                // below each other on a narrow screen
                gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    lg: 'minmax(0, 1fr) minmax(320px, 400px)',
                },
                gap: 2,
                alignItems: 'start',
            }}
        >
            {form}
            <Paper
                variant="outlined"
                component="aside"
                sx={{
                    ...sectionCardSx,
                    p: 2,
                    minWidth: 0,
                    // in sight while the form scrolls
                    position: { lg: 'sticky' },
                    top: 16,
                }}
            >
                {aside}
            </Paper>
        </Box>
    );
};

type FormSectionProps = {
    // of the title, for a control labelled by it
    titleId?: string;
    // none: a section of a single value, whose label says enough
    title?: ReactNode;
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
            aria-labelledby={title ? titleId : undefined}
            // sections of a card are told apart by space, not lines
            sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2.5 }}
        >
            {title && (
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
            )}
            <Stack gap={1.5}>{children}</Stack>
        </Box>
    );
};
