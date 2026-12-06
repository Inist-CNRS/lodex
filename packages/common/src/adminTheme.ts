// The admin has its own theme, so that editing a public site theme never changes
// the admin. The values started as a copy of the public `default` theme
// (src/app/custom/themes/default/defaultTheme.js).
// Shared by the admin app (MUI theme) and the API (CSS variables of the admin page).
// The instance management (root admin) uses the same theme in blue.

type Accent = {
    main: string;
    // text in the accent color on white, readable unlike main
    dark: string;
    // the solid button on hover
    hover: string;
    // the background of a text button on hover
    soft: string;
    secondary: string;
};

const green: Accent = {
    main: '#7dbd42',
    dark: '#4e8320',
    hover: '#6fae37',
    soft: 'rgba(125, 189, 66, .08)',
    secondary: 'rgba(125, 189, 66, .7)',
};

const blue: Accent = {
    main: '#2a7ab9',
    dark: '#1f5f99',
    hover: '#246ba3',
    soft: 'rgba(42, 122, 185, .08)',
    secondary: 'rgba(42, 122, 185, .7)',
};

const createAdminPalette = (accent: Accent) =>
    ({
        mode: 'light',
        background: {
            // as in the mockup: a light grey sidebar, white page, cards and dialogs
            default: '#fafafa',
            paper: '#ffffff',
        },
        primary: {
            main: accent.main,
            dark: accent.dark,
            secondary: accent.secondary,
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
            main: accent.main,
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
    }) as const;

export const adminPalette = createAdminPalette(green);

const hoverGrey = 'rgba(0, 0, 0, .05)';

const createAdminTheme = (accent: Accent) => {
    const palette = createAdminPalette(accent);

    // keyboard focus, on every button
    const focusRing = {
        outline: `2px solid ${accent.dark}`,
        outlineOffset: 2,
    };

    // a secondary action: white, grey border, text color
    const neutralOutline = {
        color: palette.text.primary,
        borderColor: 'rgba(0, 0, 0, .16)',
        backgroundColor: palette.background.paper,
        '&:hover': {
            borderColor: 'rgba(0, 0, 0, .28)',
            backgroundColor: '#f5f5f5',
        },
    };

    return {
        palette,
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
                    containedPrimary: {
                        '&:hover': { backgroundColor: accent.hover },
                    },
                    outlinedPrimary: neutralOutline,
                    outlinedInherit: neutralOutline,
                    outlinedError: {
                        color: '#c62828',
                        borderColor: 'rgba(244, 67, 54, .5)',
                        '&:hover': {
                            borderColor: palette.error.main,
                            backgroundColor: 'rgba(244, 67, 54, .06)',
                        },
                    },
                    textPrimary: {
                        color: accent.dark,
                        '&:hover': { backgroundColor: accent.soft },
                    },
                    textInherit: {
                        '&:hover': { backgroundColor: hoverGrey },
                    },
                },
            },
            MuiButtonGroup: {
                defaultProps: { disableElevation: true },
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
};

export const adminTheme = createAdminTheme(green);

// the instance management
export const rootAdminTheme = createAdminTheme(blue);
