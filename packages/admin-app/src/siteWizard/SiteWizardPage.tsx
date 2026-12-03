import { useContext, useEffect, useState } from 'react';
import { connect, useSelector } from 'react-redux';
import { Redirect, useHistory, useLocation } from 'react-router-dom';
import { preLoadLoaders } from '../loader';
import { fromLoaders } from '../selectors';
import { SiteReadyNoticeContext } from '../siteGeneration/SiteReadyNoticeContext';
import { useGenerationDisplay } from '../siteGeneration/useGenerationDisplay';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import withInitialData from '../withInitialData';
import { getReopenRequest, REOPEN_PARAM } from './paths';
import {
    SiteWizard,
    type SiteWizardLeaveReason,
    type SiteWizardReopen,
} from './SiteWizard';
import { shouldOpenByItself } from './SiteWizardHost';
import {
    closeSiteWizardForThisLoad,
    rememberSiteWizardDismissed,
} from './wizardDismissal';

const DATA_PATH = '/data/existing';

const SiteWizardPageComponent = ({
    preLoadLoaders: loadLoaders,
}: {
    preLoadLoaders: () => void;
}) => {
    const history = useHistory();
    const location = useLocation();
    const instanceIsEmpty = useSelector(shouldOpenByItself);
    const areLoadersLoaded = useSelector(fromLoaders.areLoadersLoaded);
    const { generation } = useSiteGeneration();
    const { isOpen, isSuccess } = useGenerationDisplay('wizard');
    const showSiteReadyNotice = useContext(SiteReadyNoticeContext);
    // a count, for each reopen to be seen by the wizard
    const [reopen, setReopen] = useState<{
        action: SiteWizardReopen;
        count: number;
    }>();
    const reopenRequest = getReopenRequest(location.search);
    const hasReopenParam = new URLSearchParams(location.search).has(
        REOPEN_PARAM,
    );
    // Once per request: a redirect that keeps the query before its removal is
    // the same request. A location without it ends it. Set while rendering,
    // so that the wizard sees it in its first render.
    const [isReopenHandled, setIsReopenHandled] = useState(false);
    if (!hasReopenParam && isReopenHandled) {
        setIsReopenHandled(false);
    }
    if (reopenRequest && !isReopenHandled) {
        setIsReopenHandled(true);
        setReopen((current) => ({
            action: reopenRequest,
            count: (current?.count ?? 0) + 1,
        }));
    }

    // without the loaders, the model catalog is empty
    useEffect(() => {
        loadLoaders();
    }, [loadLoaders]);

    // the request (or an invalid one) is removed from the history entry, so
    // that a reload or a back does not replay it
    useEffect(() => {
        if (!hasReopenParam) {
            return;
        }
        const params = new URLSearchParams(location.search);
        params.delete(REOPEN_PARAM);
        const search = params.toString();
        history.replace({
            pathname: location.pathname,
            search: search ? `?${search}` : '',
            hash: location.hash,
        });
    }, [hasReopenParam, location, history]);

    const handleLeave = (reason: SiteWizardLeaveReason) => {
        if (reason === 'dismissed') {
            rememberSiteWizardDismissed();
        } else {
            closeSiteWizardForThisLoad();
        }
        history.push(DATA_PATH);
    };

    const handleSuccessClose = () => {
        showSiteReadyNotice();
        history.push(DATA_PATH);
    };

    // an instance with data or a model has nothing to set up, unless the
    // generation of the wizard is shown (undefined: not known yet). Without
    // the loaders, the instance always looks not empty: wait for them.
    if (
        areLoadersLoaded &&
        !instanceIsEmpty &&
        generation !== undefined &&
        !isOpen &&
        !isSuccess
    ) {
        return <Redirect to={DATA_PATH} />;
    }

    return (
        <SiteWizard
            onLeave={handleLeave}
            reopen={reopen}
            onSuccessClose={handleSuccessClose}
        />
    );
};

export const SiteWizardPage = withInitialData(
    connect(null, { preLoadLoaders })(SiteWizardPageComponent),
);
