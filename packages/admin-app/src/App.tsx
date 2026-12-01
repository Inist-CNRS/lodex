import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';

import AppBar from './Appbar/AppBar';
import getTitle from '@lodex/frontend-common/utils/getTitle';
import { Progress } from './progress/Progress';
import { SiteGenerationDialog } from './siteGeneration/SiteGenerationDialog';
import { SiteReadyAlert } from './siteGeneration/SiteReadyAlert';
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
    // from the closing of the popup of a generated and published site, until
    // the admin closes it or reloads
    const [isSiteReadyNoticeShown, setIsSiteReadyNoticeShown] = useState(false);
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
                <AppBar isPublishedSiteHighlighted={isSiteReadyNoticeShown} />
                {/*
                 // @ts-expect-error TS2322 */}
                <div style={styles.contentLayout}>
                    <Sidebar />
                    {/*
                     // @ts-expect-error TS2322 */}
                    <div className="body" style={styles.body}>
                        {isSiteReadyNoticeShown && (
                            <SiteReadyAlert
                                onClose={() => setIsSiteReadyNoticeShown(false)}
                            />
                        )}
                        {children}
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
                        // wider than the default 320px: errors are long
                        style={
                            {
                                '--toastify-toast-width': '420px',
                            } as React.CSSProperties
                        }
                    />
                </div>
            </div>
            <Progress />
            <SiteGenerationDialog onSuccessClose={setIsSiteReadyNoticeShown} />
        </SidebarContext.Provider>
    );
};

export default AppComponent;
