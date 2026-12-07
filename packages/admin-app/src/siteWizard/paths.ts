import type { SiteWizardReopen } from './SiteWizard';

export const SITE_WIZARD_PATH = '/site-wizard';

// opened from the data screens to generate from a model: the welcome,
// which offers that choice, is skipped
export const START_PARAM = 'fromModel';
export const SITE_WIZARD_START_PATH = `${SITE_WIZARD_PATH}?${START_PARAM}`;

// where the wizard leaves to
export const DATA_PATH = '/data/existing';

// set by the progress dialog when a failed data import is retried, or its
// data changed. In the query, not the location state: the admin's hash
// history drops the state.
export const REOPEN_PARAM = 'reopenSiteWizard';

export const getSiteWizardReopenSearch = (action: SiteWizardReopen) =>
    `?${REOPEN_PARAM}=${action}`;

export const getReopenRequest = (
    search: string,
): SiteWizardReopen | undefined => {
    const action = new URLSearchParams(search).get(REOPEN_PARAM);
    return action === 'retryImport' || action === 'changeData'
        ? action
        : undefined;
};
