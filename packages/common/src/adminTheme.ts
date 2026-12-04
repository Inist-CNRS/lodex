// The admin has its own theme, so that editing a public site theme never changes
// the admin. The values started as a copy of the public `default` theme
// (src/app/custom/themes/default/defaultTheme.js).
// Shared by the admin app (MUI theme) and the API (CSS variables of the admin page).
export const adminPalette = {
    mode: 'light',
    background: {
        // as in the mockup: a light grey sidebar, white page, cards and dialogs
        default: '#fafafa',
        paper: '#ffffff',
    },
    primary: {
        main: '#7dbd42',
        // text in green on white, readable unlike main
        dark: '#4e8320',
        secondary: 'rgba(125, 189, 66, .7)',
        contrastText: '#fff',
    },
    secondary: {
        main: '#f48022',
        contrastText: '#fff',
    },
    info: {
        main: '#b22f90',
    },
    warning: {
        main: '#f48022',
        contrastText: '#fff',
    },
    error: {
        main: '#f44336',
    },
    success: {
        main: '#7dbd42',
        contrastText: '#fff',
    },
    text: {
        main: 'rgb(98,99,104)',
        primary: 'rgb(98,99,104)',
        secondary: 'rgba(98,99,104,0.75)',
        disabled: 'rgba(98,99,104,0.55)',
    },
    contrastThreshold: 3,
    danger: {
        main: '#f44336',
        contrastText: '#fff',
    },
    neutral: {
        main: '#e0e0e0',
    },
    neutralDark: {
        main: '#555',
        secondary: 'rgb(98, 99, 104)',
        veryDark: '#333',
        dark: '#555',
        light: 'rgb(98, 99, 104, 0.5)',
        lighter: 'rgb(98, 99, 104, 0.15)',
        veryLight: 'rgb(98, 99, 104, 0.1)',
        transparent: 'rgba(0, 0, 0, .1)',
    },
    contrast: {
        main: '#fff',
        light: 'rgba(255, 255, 255, .2)',
    },
} as const;

const hoverGrey = 'rgba(0, 0, 0, .05)';

// keyboard focus, on every button
const focusRing = {
    outline: `2px solid ${adminPalette.primary.dark}`,
    outlineOffset: 2,
};

// a secondary action: white, grey border, text color
const neutralOutline = {
    color: adminPalette.text.primary,
    borderColor: 'rgba(0, 0, 0, .16)',
    backgroundColor: adminPalette.background.paper,
    '&:hover': {
        borderColor: 'rgba(0, 0, 0, .28)',
        backgroundColor: '#f5f5f5',
    },
};

export const adminTheme = {
    palette: adminPalette,
    typography: {
        // buttons, tabs and toggles as written, not in capitals
        button: { textTransform: 'none' },
    },
    components: {
        // One family of buttons, as in the mockup: the main action in solid
        // green, the other actions in grey outline, a deletion in red, a
        // toolbar action in green text. Same corners, heights and focus ring
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: {
                    borderRadius: 6,
                    fontWeight: 500,
                    lineHeight: 1.5,
                    transition:
                        'background-color .15s, border-color .15s, color .15s',
                    '&.Mui-focusVisible': focusRing,
                    // the CancelButton shared with the public site: a grey
                    // outline here too
                    '&.cancel-button': {
                        ...neutralOutline,
                        padding: '5px 15px',
                        border: '1px solid rgba(0, 0, 0, .16)',
                        '&:hover': {
                            ...neutralOutline['&:hover'],
                            textDecoration: 'none',
                        },
                    },
                },
                sizeMedium: { minHeight: 36, fontSize: 14 },
                // one height for small buttons, with text, icon or both
                sizeSmall: { minHeight: 28, fontSize: 13 },
                // a page's call to action, e.g. the upload
                sizeLarge: { minHeight: 42, fontSize: 14 },
                // the darker green: white text on it is readable (4.6:1)
                containedPrimary: {
                    backgroundColor: adminPalette.primary.dark,
                    '&:hover': { backgroundColor: '#43721b' },
                },
                outlinedPrimary: neutralOutline,
                outlinedInherit: neutralOutline,
                outlinedError: {
                    color: '#c62828',
                    borderColor: 'rgba(244, 67, 54, .5)',
                    '&:hover': {
                        borderColor: adminPalette.error.main,
                        backgroundColor: 'rgba(244, 67, 54, .06)',
                    },
                },
                textPrimary: {
                    color: adminPalette.primary.dark,
                    '&:hover': { backgroundColor: 'rgba(125, 189, 66, .08)' },
                },
                textInherit: {
                    '&:hover': { backgroundColor: hoverGrey },
                },
            },
        },
        MuiButtonGroup: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                // the line between two green buttons, e.g. New field and its menu
                groupedContainedPrimary: {
                    '&:not(:last-of-type)': {
                        borderColor: 'rgba(255, 255, 255, .4)',
                    },
                },
            },
        },
        // rounded squares, not circles, as the buttons
        MuiIconButton: {
            styleOverrides: {
                root: {
                    borderRadius: 6,
                    '&:hover': { backgroundColor: hoverGrey },
                    '&.Mui-focusVisible': focusRing,
                },
                sizeSmall: { padding: 5 },
                sizeMedium: { padding: 6 },
            },
        },
        MuiToggleButton: {
            styleOverrides: {
                root: { '&.Mui-focusVisible': focusRing },
            },
        },
    },
} as const;
