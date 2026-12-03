import type { SiteWizardReopen } from './SiteWizard';

export const SITE_WIZARD_PATH = '/site-wizard';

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
