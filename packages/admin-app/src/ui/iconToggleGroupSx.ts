import { alpha, type Theme } from '@mui/material';

// A group of toggle buttons side by side, each icon above its label, the
// chosen ones tinted (field scopes, value source)
export const iconToggleGroupSx = {
    display: 'flex',
    flexWrap: 'wrap',
    '& .MuiToggleButton-root': {
        // they share the row; a label stays on its own line
        flex: '1 1 auto',
        flexDirection: 'column',
        gap: 0.25,
        px: 0.75,
        py: 0.75,
        lineHeight: 1.3,
        whiteSpace: 'nowrap',
        fontSize: 13,
        textTransform: 'none',
        color: 'text.secondary',
    },
    '& .MuiToggleButton-root .MuiSvgIcon-root': { fontSize: 20 },
    '& .MuiToggleButton-root.Mui-selected': {
        color: 'primary.dark',
        backgroundColor: (theme: Theme) =>
            alpha(theme.palette.primary.main, 0.14),
    },
};
