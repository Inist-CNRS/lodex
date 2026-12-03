import { useCallback, useMemo, useRef, type ReactNode } from 'react';
import { useSelector } from 'react-redux';
import { Redirect, useHistory } from 'react-router-dom';
import { isSiteGenerationActive, URI_FIELD_NAME } from '@lodex/common';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { fromLoaders, fromParsing, fromPublication } from '../selectors';
import type { State } from '../reducers';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import { SITE_WIZARD_PATH } from './paths';
import { SiteWizardContext } from './SiteWizardContext';
import {
    forgetSiteWizardClosedForThisLoad,
    isSiteWizardClosedForThisLoad,
    isSiteWizardDismissed,
} from './wizardDismissal';

const hasNoData = (state: State) =>
    fromParsing.isInitialized(state) &&
    !fromParsing.isParsingLoading(state) &&
    fromParsing.canUpload(state);

// generating a site replaces the model: do not offer it once one was set up
// (an empty instance may still hold the default uri field, and 'new' is the
// field being added). A failed load says nothing about the model.
const hasNoModel = (state: State) =>
    fromPublication.isInitialized(state) &&
    !fromPublication.isPublicationLoading(state) &&
    !fromPublication.hasLoadError(state) &&
    !fromFields
        .getFieldNames(state)
        .some((name) => name !== URI_FIELD_NAME && name !== 'new');

// the displayable models depend on the loaders: without them, the wizard
// would briefly say that no model is available
export const shouldOpenByItself = (state: State) =>
    hasNoData(state) &&
    hasNoModel(state) &&
    fromLoaders.areLoadersLoaded(state);

type SiteWizardHostProps = {
    // whether the current screen is the one offering the wizard
    active: boolean;
    children: ReactNode;
};

/**
 * Sends an empty instance from the data screen to the site wizard page, and
 * lets the data screens go back to it (SiteWizardContext).
 */
export const SiteWizardHost = ({ active, children }: SiteWizardHostProps) => {
    const instanceIsEmpty = useSelector(shouldOpenByItself);
    const { generation } = useSiteGeneration();
    const hasSeenActiveGeneration = useRef(false);
    const history = useHistory();

    // the progress dialog shows an active generation: the wizard must not
    // hide it (undefined: the generation is not known yet)
    const isGenerationActive = isSiteGenerationActive(generation?.status);
    if (isGenerationActive) {
        hasSeenActiveGeneration.current = true;
    }
    // a reload during the data import shows an empty instance: the wizard
    // waits for the end of the generation. A site generated meanwhile looks
    // empty until the instance is reloaded: it does not open the wizard.
    const opensByItself =
        instanceIsEmpty &&
        generation !== undefined &&
        !isGenerationActive &&
        !(hasSeenActiveGeneration.current && generation?.status === 'done');

    const openWizard = useCallback(() => {
        forgetSiteWizardClosedForThisLoad();
        history.push(SITE_WIZARD_PATH);
    }, [history]);

    const contextValue = useMemo(() => ({ openWizard }), [openWizard]);

    return (
        <SiteWizardContext.Provider value={contextValue}>
            {children}
            {active &&
                opensByItself &&
                !isSiteWizardDismissed() &&
                !isSiteWizardClosedForThisLoad() && (
                    <Redirect to={SITE_WIZARD_PATH} />
                )}
        </SiteWizardContext.Provider>
    );
};
