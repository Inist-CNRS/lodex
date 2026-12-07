import { Box } from '@mui/material';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useSelector } from 'react-redux';
import { useRouteMatch } from 'react-router-dom';

import AppBar, { APPBAR_HEIGHT, useIsMobile } from './Appbar/AppBar';
import getTitle from '@lodex/frontend-common/utils/getTitle';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';
import { Progress } from './progress/Progress';
import { SiteGenerationDialog } from './siteGeneration/SiteGenerationDialog';
import {
    SiteReadyAlert,
    useSiteReadyNotice,
} from './siteGeneration/SiteReadyAlert';
import { SiteReadyNoticeContext } from './siteGeneration/SiteReadyNoticeContext';
import { SITE_WIZARD_PATH } from './siteWizard/paths';
import { Sidebar } from './Sidebar/Sidebar';
import { ToastContainer } from 'react-toastify';
// @ts-expect-error TS2882
import 'react-toastify/ReactToastify.css';

type AppComponentProps = {
    children: React.ReactNode;
    tenant?: string;
};

export const AppComponent = ({ children, tenant }: AppComponentProps) => {
    const siteReadyNotice = useSiteReadyNotice();
    const isAdmin = useSelector(fromUser.isAdmin);
    const isMobile = useIsMobile();
    const isWizardPage = !!useRouteMatch(SITE_WIZARD_PATH);
    // full bleed: the page draws its own background
    const isLoginPage = !!useRouteMatch('/login');

    return (
        <>
            <Helmet>
                {/*
                 // @ts-expect-error TS2554 */}
                <title>{getTitle(tenant)}</title>
                <style type="text/css">{`
                html, body { min-height: 100%; background: #fff }
            `}</style>
            </Helmet>
            <AppBar
                isPublishedSiteHighlighted={siteReadyNotice.isShown}
                minimal={isWizardPage}
            />
            <Box sx={{ display: 'flex' }}>
                {/* the site wizard page is a focused flow, without the sidebar */}
                {isAdmin && !isMobile && !isWizardPage && (
                    <Sidebar top={APPBAR_HEIGHT} />
                )}
                {/* a column: a page can fill the height left below the site ready alert */}
                <Box
                    component="main"
                    className="body"
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        minWidth: 0,
                        minHeight: `calc(100vh - ${APPBAR_HEIGHT}px)`,
                        p:
                            isWizardPage || isLoginPage
                                ? 0
                                : { xs: 1.5, md: 2.5 },
                        pb: { xs: 0, md: 0 },
                        // clip, not hidden: hidden would make it a scroll
                        // container, and the docks of the forms would no
                        // longer stick to the bottom of the window
                        overflowX: 'clip',
                    }}
                >
                    {siteReadyNotice.isShown && !isWizardPage && (
                        <SiteReadyAlert onClose={siteReadyNotice.close} />
                    )}
                    <SiteReadyNoticeContext.Provider
                        value={siteReadyNotice.show}
                    >
                        {children}
                    </SiteReadyNoticeContext.Provider>
                </Box>
            </Box>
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
                // as wide as its message, up to 420px for long errors.
                // The cap is on the container: the error toasts of
                // `@lodex/common` replace `toastStyle` with their own
                style={
                    {
                        '--toastify-toast-width': 'fit-content',
                        maxWidth: 420,
                    } as React.CSSProperties
                }
            />
            <Progress />
            <SiteGenerationDialog />
        </>
    );
};

export default AppComponent;
