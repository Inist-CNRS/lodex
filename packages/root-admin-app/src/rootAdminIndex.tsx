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

import { getLocale, ROOT_ROLE } from '@lodex/common';
import { I18NComponent } from '@lodex/frontend-common/i18n/I18NContext';
import phrasesFor from '@lodex/frontend-common/i18n/translations';
import { frFR as frFRDatagrid, enUS as enUSDatagrid } from '@mui/x-data-grid';
import { frFR, enUS } from '@mui/material/locale';
import rootTheme from '../../../src/app/custom/themes/rootTheme';
import { AppBar, Box, Button, Toolbar, Typography } from '@mui/material';

import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import Tenants from './Tenants';
import LoginForm from './LoginForm';
import SystemLoad from './SystemLoad';
import StartInstance from './StartInstance';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';

const localesMUI = new Map([
    ['fr', { ...frFR, ...frFRDatagrid }],
    ['en', { ...enUS, ...enUSDatagrid }],
]);

const locale = getLocale();

const client = new QueryClient();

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
            <ThemeProvider
                // @ts-expect-error TS2345
                theme={createThemeMui(rootTheme, localesMUI.get(locale))} // TODO: Replace theme to be blue
            >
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
                            <div>
                                <AppBar position="static">
                                    <Toolbar>
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                flex: 1,
                                                alignItems: 'stretch',
                                            }}
                                        >
                                            <Typography
                                                variant="h6"
                                                color="inherit"
                                                sx={{
                                                    marginTop: 'auto',
                                                    marginBottom: 'auto',
                                                    marginRight: 'auto',
                                                }}
                                            >
                                                Configuration des instances
                                            </Typography>
                                            {isLoggedIn && (
                                                <>
                                                    <SystemLoad />
                                                    <Button
                                                        onClick={handleLogout}
                                                        aria-label="signout"
                                                        color="inherit"
                                                    >
                                                        <ExitToAppIcon />
                                                        <Box
                                                            component="span"
                                                            ml={1}
                                                        >
                                                            Déconnexion
                                                        </Box>
                                                    </Button>
                                                </>
                                            )}
                                        </Box>
                                    </Toolbar>
                                </AppBar>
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
                                        {isLoggedIn && role === ROOT_ROLE ? (
                                            <Tenants
                                                handleLogout={handleLogout}
                                            />
                                        ) : (
                                            <Redirect to="/login" />
                                        )}
                                    </Route>
                                </Switch>
                            </div>
                        </Route>
                    </Switch>
                </Router>
            </ThemeProvider>
        </QueryClientProvider>
    );
}

const root = createRoot(document.getElementById('root')!);

root.render(<RootAdmin />);
