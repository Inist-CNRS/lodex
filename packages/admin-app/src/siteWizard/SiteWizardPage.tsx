import { useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useHistory, useLocation } from 'react-router-dom';
import { LinearProgress } from '@mui/material';
import { preLoadLoaders } from '../loader';
import type { State } from '../reducers';
import { fromLoaders, fromParsing } from '../selectors';
import { SiteReadyNoticeContext } from '../siteGeneration/SiteReadyNoticeContext';
import { useGenerationDisplay } from '../siteGeneration/useGenerationDisplay';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import withInitialData from '../withInitialData';
import {
    DATA_PATH,
    getReopenRequest,
    REOPEN_PARAM,
    START_PARAM,
} from './paths';
import {
    SiteWizard,
    type SiteWizardLeaveReason,
    type SiteWizardReopen,
} from './SiteWizard';
import {
    closeSiteWizardForThisLoad,
    rememberSiteWizardDismissed,
} from './wizardDismissal';

// only a known dataset sends the page away: while the stores (re)load, the
// instance must not look full. A model alone does not: the data screen
// still offers to generate the site from a model.
const hasData = (state: State) =>
    fromParsing.isInitialized(state) &&
    !fromParsing.isParsingLoading(state) &&
    !fromParsing.canUpload(state);

const SiteWizardPageComponent = () => {
    const dispatch = useDispatch();
    const history = useHistory();
    const location = useLocation();
    const instanceHasData = useSelector(hasData);
    // a failed load settles too: the wizard then shows what it can
    const haveLoadersSettled = useSelector(fromLoaders.haveLoadersSettled);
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
    const hasStartParam = new URLSearchParams(location.search).has(START_PARAM);
    // read once: removed from the location below, so that a reload restores
    // the draft instead of starting over
    const [startsOnFirstStep] = useState(hasStartParam);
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
        dispatch(preLoadLoaders());
    }, [dispatch]);

    // the request (or an invalid one) and the start from a model are removed
    // from the history entry, so that a reload or a back does not replay them
    useEffect(() => {
        if (!hasReopenParam && !hasStartParam) {
            return;
        }
        const params = new URLSearchParams(location.search);
        params.delete(REOPEN_PARAM);
        params.delete(START_PARAM);
        const search = params.toString();
        history.replace({
            pathname: location.pathname,
            search: search ? `?${search}` : '',
            hash: location.hash,
        });
    }, [hasReopenParam, hasStartParam, location, history]);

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

    // without the loaders, the welcome would say that no model is available;
    // without the generation (undefined: not known yet), it would show over
    // a running one
    if (!haveLoadersSettled || generation === undefined) {
        return <LinearProgress />;
    }

    // a generation of the wizard is followed here, even once it filled the
    // instance
    if (instanceHasData && !isOpen && !isSuccess) {
        return <Redirect to={DATA_PATH} />;
    }

    return (
        <SiteWizard
            onLeave={handleLeave}
            reopen={reopen}
            onSuccessClose={handleSuccessClose}
            startsOnFirstStep={startsOnFirstStep}
        />
    );
};

// a direct load loads the stores; a visit from the admin keeps them as
// loaded, instead of reloading them for nothing
export const SiteWizardPage = withInitialData(SiteWizardPageComponent, true);
