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
        // clip, not hidden: hidden makes it a scroll container that never
        // scrolls, and position: sticky in a page then sticks to nothing
        overflowX: 'clip',
        // a flex item is as wide as its content unless it scrolls: keep it
        // within the window, as with hidden
        minWidth: 0,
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
                </div>
            </div>
            <Progress />
            <SiteGenerationDialog />
        </SidebarContext.Provider>
    );
};

export default AppComponent;
