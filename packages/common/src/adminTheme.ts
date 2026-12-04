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

export const adminTheme = {
    palette: adminPalette,
    typography: {
        // buttons, tabs and toggles as written, not in capitals
        button: { textTransform: 'none' },
    },
    components: {
        // flat buttons, outlined and text ones in a readable green
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: { borderRadius: 6, fontWeight: 500 },
                // one height for small buttons, with text, icon or both
                sizeSmall: { minHeight: 28, lineHeight: 1.5 },
                containedPrimary: {
                    '&:hover': { backgroundColor: '#6fae37' },
                },
                outlinedPrimary: {
                    color: adminPalette.primary.dark,
                    borderColor: adminPalette.primary.main,
                    '&:hover': {
                        borderColor: adminPalette.primary.main,
                        backgroundColor: 'rgba(125, 189, 66, .08)',
                    },
                },
                textPrimary: {
                    color: adminPalette.primary.dark,
                    '&:hover': { backgroundColor: 'rgba(125, 189, 66, .08)' },
                },
            },
        },
        MuiButtonGroup: {
            defaultProps: { disableElevation: true },
        },
    },
} as const;
