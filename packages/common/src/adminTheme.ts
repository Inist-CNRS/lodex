// The admin has its own theme, so that editing a public site theme never changes
// the admin. The values started as a copy of the public `default` theme
// (src/app/custom/themes/default/defaultTheme.js).
// Shared by the admin app (MUI theme) and the API (CSS variables of the admin page).
export const adminPalette = {
    mode: 'light',
    background: {
        default: '#fafafa',
        paper: '#fafafa',
    },
    primary: {
        main: '#7dbd42',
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
};
