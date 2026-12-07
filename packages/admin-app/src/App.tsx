import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useRouteMatch } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';

import AppBar from './Appbar/AppBar';
import getTitle from '@lodex/frontend-common/utils/getTitle';
import { Progress } from './progress/Progress';
import { SiteGenerationDialog } from './siteGeneration/SiteGenerationDialog';
import {
    SiteReadyAlert,
    useSiteReadyNotice,
} from './siteGeneration/SiteReadyAlert';
import { SiteReadyNoticeContext } from './siteGeneration/SiteReadyNoticeContext';
import { SITE_WIZARD_PATH } from './siteWizard/paths';
import { SidebarContext } from './Sidebar/SidebarContext';
import Sidebar from './Sidebar/Sidebar';
import { ToastContainer } from 'react-toastify';
// @ts-expect-error TS2882
import 'react-toastify/ReactToastify.css';

const styles = {
    layout: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
    },
    contentLayout: { display: 'flex', flex: 1, flexDirection: 'row' },
    // a column: a page can fill the height left below the site ready alert
    body: {
        display: 'flex',
        flexDirection: 'column',
        padding: '75px 20px 0px 20px',
        flex: 1,
        overflowX: 'hidden',
        background: 'white',
    },
};

type AppComponentProps = {
    children: React.ReactNode;
    tenant?: string;
};

export const AppComponent = ({ children, tenant }: AppComponentProps) => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const siteReadyNotice = useSiteReadyNotice();
    const theme = useTheme();
    const isWizardPage = !!useRouteMatch(SITE_WIZARD_PATH);
    const bodyStyle = {
        ...styles.body,
        ...(isWizardPage && {
            padding: '64px 0 0',
            background: theme.palette.background.default,
        }),
    } as React.CSSProperties;
    const sidebarContextValue = useMemo(
        () => ({
            open: sidebarOpen,
            setSidebarOpen,
        }),
        [sidebarOpen],
    );

    return (
        // @ts-expect-error TS2322
        <SidebarContext.Provider value={sidebarContextValue}>
            <Helmet>
                {/*
                 // @ts-expect-error TS2554 */}
                <title>{getTitle(tenant)}</title>
                <style type="text/css">{`
                html, body { height: 100%; background: #efefef }
                #root { height: 100%; }
                /* stacked notifications keep the width of their message */
                .Toastify__toast-container .Toastify__toast--stacked { width: fit-content; }
                /* a text message is a bare text node, which the library's
                   rule hiding the notifications behind the newest misses */
                .Toastify__toast--stacked[data-collapsed='true']:not(:last-child) { color: transparent; }
            `}</style>
            </Helmet>
            {/*
             // @ts-expect-error TS2322 */}
            <div style={styles.layout}>
                <AppBar
                    isPublishedSiteHighlighted={siteReadyNotice.isShown}
                    minimal={isWizardPage}
                />
                {/*
                 // @ts-expect-error TS2322 */}
                <div style={styles.contentLayout}>
                    <Sidebar />
                    <div className="body" style={bodyStyle}>
                        {siteReadyNotice.isShown && !isWizardPage && (
                            <SiteReadyAlert onClose={siteReadyNotice.close} />
                        )}
                        <SiteReadyNoticeContext.Provider
                            value={siteReadyNotice.show}
                        >
                            {children}
                        </SiteReadyNoticeContext.Provider>
                    </div>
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
                        // several notifications pile up, hovering spreads them
                        stacked
                        // as wide as its message, up to 420px for long errors.
                        // The cap is on the container: the error toasts of
                        // `@lodex/common` replace `toastStyle` with their own.
                        // A width, not a max: stacked notifications are
                        // absolute, a `fit-content` container would be empty
                        style={
                            {
                                '--toastify-toast-width': 'fit-content',
                                width: 'min(420px, 100vw)',
                            } as React.CSSProperties
                        }
                    />
                </div>
            </div>
            <Progress />
            <SiteGenerationDialog />
        </SidebarContext.Provider>
    );
};

export default AppComponent;
