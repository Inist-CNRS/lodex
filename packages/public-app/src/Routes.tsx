import { useEffect } from 'react';
import { connect } from 'react-redux';
import { Route } from 'react-router-dom';

import type { Page } from '@lodex/common';
import Container from '@mui/material/Container';
import { ToastContainer } from 'react-toastify';
import { initializeLanguage } from '@lodex/frontend-common/i18n';
import Login from '@lodex/frontend-common/user/Login';
import { default as CustomPage } from './CustomPage';
import Home from './Home';
import ScrollToTop from './ScrollToTop';
import Version from './Version';
import { default as Breadcrumb } from './breadcrumb/Breadcrumb';
import { loadDisplayConfig } from './displayConfig/reducer';
import { AiSearchPage } from './aiSearch/AiSearchPage';
import { getPageRoute } from './annotation/useResourceUri';
import GraphPage from './graph/GraphPage';
import { default as NavBar } from './menu/NavBar';
import { loadMenu } from './menu/reducer';
import Resource from './resource/Resource';
import { SearchPage } from './search/SearchPage';
import { fromMenu } from './selectors';

const notLogin = new RegExp('^(?!.*(/login)).*$');

interface RoutesProps {
    customRoutes?: string[];
    pages?: Page[];
    loadMenu(...args: unknown[]): unknown;
    loadDisplayConfig(...args: unknown[]): unknown;
    initializeLanguage(...args: unknown[]): unknown;
    history: object;
    tenant?: string;
}

const Routes = (props: RoutesProps) => {
    useEffect(() => {
        props.loadMenu();
        props.loadDisplayConfig();
        props.initializeLanguage();
    }, []);

    const { customRoutes, pages, tenant } = props;
    if (!customRoutes) {
        return null;
    }

    return (
        <>
            <ScrollToTop />
            {/*
         // @ts-expect-error TS2769 */}
            <Route path={notLogin} component={Breadcrumb} />
            <div id="content">
                <Container maxWidth="xl" className="container">
                    <Route
                        path="/"
                        exact
                        // @ts-expect-error TS2322
                        render={(props) => <Home {...props} tenant={tenant} />}
                    />
                    <Route
                        path="/resource"
                        render={(props) => (
                            // @ts-expect-error TS2322
                            <Resource {...props} tenant={tenant} />
                        )}
                    />
                    <Route
                        path="/ark:/:naan/:rest"
                        render={(props) => (
                            // @ts-expect-error TS2322
                            <Resource {...props} tenant={tenant} />
                        )}
                    />
                    <Route
                        path="/uid:/:uri"
                        render={(props) => (
                            <Resource {...props} tenant={tenant} />
                        )}
                    />
                    <Route
                        path="/graph/:name"
                        render={(props: any) => (
                            <GraphPage {...props} tenant={tenant} />
                        )}
                    />

                    <Route
                        exact
                        path="/search"
                        render={() => <SearchPage tenant={tenant} />}
                    />

                    <Route exact path="/ai-search" component={AiSearchPage} />

                    <Route path="/login" component={Login} />

                    {pages?.map((page) => (
                        <Route
                            key={page._id}
                            exact
                            path={
                                page.layout === 'summary'
                                    ? `${getPageRoute(page.slug)}/:fieldName?`
                                    : getPageRoute(page.slug)
                            }
                            render={({ match }) => (
                                <Home
                                    // @ts-expect-error TS2322
                                    tenant={tenant}
                                    page={page}
                                    fieldName={match.params.fieldName}
                                />
                            )}
                        />
                    ))}

                    {customRoutes.map((link) => (
                        <Route
                            key={link}
                            exact
                            path={link}
                            component={CustomPage}
                        />
                    ))}
                </Container>

                <ToastContainer
                    position="bottom-left"
                    autoClose={5000}
                    hideProgressBar
                    newestOnTop={false}
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="colored"
                    style={{
                        bottom: '72px',
                    }}
                />
            </div>
            {/* Nav Bar and version footer */}
            <Route
                // @ts-expect-error TS2769
                path={notLogin}
                render={(props) => <NavBar {...props} />}
            />
            <Version />
        </>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    customRoutes: fromMenu.getCustomRoutes(state),
    pages: fromMenu.getPages(state),
});

const mapDispatchToProps = {
    loadMenu,
    loadDisplayConfig,
    initializeLanguage,
};

export default connect(mapStateToProps, mapDispatchToProps)(Routes);
