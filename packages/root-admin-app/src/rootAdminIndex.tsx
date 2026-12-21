import '@babel/polyfill';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    BrowserRouter as Router,
    Switch,
    Route,
    Redirect,
} from 'react-router-dom';

import {
    createTheme as createThemeMui,
    ThemeProvider,
} from '@mui/material/styles';

import { getLocale, ROOT_ROLE, rootAdminTheme } from '@lodex/common';
import { I18NComponent } from '@lodex/frontend-common/i18n/I18NContext';
import phrasesFor from '@lodex/frontend-common/i18n/translations';
import { frFR as frFRDatagrid } from '@mui/x-data-grid';
import { frFR } from '@mui/material/locale';
import {
    Box,
    Button,
    IconButton,
    useMediaQuery,
    type Theme,
} from '@mui/material';

import LogoutIcon from '@mui/icons-material/Logout';
import Tenants from './Tenants';
import LoginForm from './LoginForm';
import SystemLoad from './SystemLoad';
import StartInstance from './StartInstance';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
// the base styles of the admin page
// @ts-expect-error TS2307: stylesheet bundled by Vite
import '../../admin-app/src/theme/admin.css';

// the instance management is in French only: the grid too
const theme = createThemeMui(rootAdminTheme, frFR, frFRDatagrid);

const client = new QueryClient();

// the page to create an instance follows the browser language
const locale = getLocale();

// as the admin's top bar (admin-app/src/Appbar/AppBar.tsx)
const APPBAR_HEIGHT = 56;

type TopBarProps = {
    isLoggedIn: boolean;
    onLogout(): void;
};

const TopBar = ({ isLoggedIn, onLogout }: TopBarProps) => {
    const isPhone = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down('sm'),
    );
    return (
        <Box
            component="header"
            sx={{
                position: 'sticky',
                top: 0,
                zIndex: 'appBar',
                height: APPBAR_HEIGHT,
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                px: { xs: 1.5, md: 2 },
                backgroundColor: 'common.white',
                borderBottom: 1,
                borderColor: 'divider',
            }}
        >
            <Box
                component="span"
                sx={{
                    fontWeight: 500,
                    fontSize: 17,
                    letterSpacing: '.04em',
                    color: 'primary.main',
                }}
            >
                LODEX
            </Box>
            <Box component="span" sx={{ color: 'divider' }}>
                /
            </Box>
            <Box
                component="span"
                sx={{
                    fontSize: 14,
                    color: 'text.primary',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                }}
            >
                {isPhone ? 'Instances' : 'Configuration des instances'}
            </Box>
            {isLoggedIn && (
                <Box
                    sx={{
                        ml: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: { xs: 1, md: 2 },
                    }}
                >
                    <SystemLoad showPercent={!isPhone} />
                    {isPhone ? (
                        <IconButton
                            onClick={onLogout}
                            aria-label="Déconnexion"
                            title="Déconnexion"
                        >
                            <LogoutIcon />
                        </IconButton>
                    ) : (
                        <Button
                            variant="outlined"
                            startIcon={<LogoutIcon />}
                            onClick={onLogout}
                        >
                            Déconnexion
                        </Button>
                    )}
                </Box>
            )}
        </Box>
    );
};

function RootAdmin() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [role, setRole] = useState('');

    useEffect(() => {
        // if no cookie found, remove the user from localStorage
        // @ts-expect-error TS2345
        const user = JSON.parse(localStorage.getItem('root-admin-user'));
        if (user && user.role === ROOT_ROLE) {
            setIsLoggedIn(true);
            setRole(user.role);
        }
    }, []);

    const handleLogout = () => {
        setIsLoggedIn(false);
        setRole('');
        localStorage.removeItem('root-admin-user');
        fetch('/api/logout', {
            credentials: 'include',
            method: 'POST',
            headers: {
                'X-Lodex-Tenant': 'admin',
            },
        }).then((response) => response.json());
    };

    return (
        <QueryClientProvider client={client}>
            <ThemeProvider theme={theme}>
                <Router basename="/instances">
                    <Switch>
                        {/* public page, without the administration bar */}
                        <Route exact path="/start">
                            <I18NComponent
                                locale={locale === 'fr' ? 'fr' : 'en'}
                                phrases={phrasesFor(locale)}
                                setLanguage={() => {}}
                            >
                                <StartInstance />
                            </I18NComponent>
                        </Route>
                        <Route>
                            <Box
                                sx={{
                                    minHeight: '100vh',
                                    display: 'flex',
                                    flexDirection: 'column',
                                }}
                            >
                                <TopBar
                                    isLoggedIn={isLoggedIn}
                                    onLogout={handleLogout}
                                />
                                <Box
                                    component="main"
                                    sx={{
                                        flex: 1,
                                        minWidth: 0,
                                        display: 'flex',
                                        flexDirection: 'column',
                                    }}
                                >
                                    <Switch>
                                        <Route exact path="/">
                                            {isLoggedIn ? (
                                                <Redirect to="/admin" />
                                            ) : (
                                                <Redirect to="/login" />
                                            )}
                                        </Route>
                                        <Route exact path="/login">
                                            {isLoggedIn ? (
                                                <Redirect to="/admin" />
                                            ) : (
                                                <LoginForm />
                                            )}
                                        </Route>
                                        <Route path="/admin">
                                            {isLoggedIn &&
                                            role === ROOT_ROLE ? (
                                                <Tenants
                                                    handleLogout={handleLogout}
                                                />
                                            ) : (
                                                <Redirect to="/login" />
                                            )}
                                        </Route>
                                    </Switch>
                                </Box>
                            </Box>
                        </Route>
                    </Switch>
                </Router>
            </ThemeProvider>
        </QueryClientProvider>
    );
}

const root = createRoot(document.getElementById('root')!);

root.render(<RootAdmin />);
