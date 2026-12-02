import type { DatasetSourceTab } from '../upload/DatasetSourceInput';
import { getTenantKey } from './wizardDismissal';

// the choices of the wizard, but the files: a browser cannot select a
// file again by itself, the user does it from their names. runId: the
// generation they started, the only one they are recalled for
export type RememberedWizardChoices = {
    runId?: string;
    modelId: string;
    tab: DatasetSourceTab;
    url: string;
    text: string;
    fileNames: string[];
    siteName: string;
    siteDescription: string;
    theme: string;
    autoPublish: boolean;
};

const getKey = () => getTenantKey('lodex-site-wizard-choices');

// Kept for the tab (a reload), until the generation ends: a failed data
// import reopens the wizard with them, even once its memory is gone
export const rememberWizardChoices = (choices: RememberedWizardChoices) => {
    try {
        sessionStorage.setItem(getKey(), JSON.stringify(choices));
    } catch {
        // without storage, a reload loses the choices
    }
};

export const recallWizardChoices = (): RememberedWizardChoices | null => {
    try {
        return JSON.parse(sessionStorage.getItem(getKey()) ?? 'null');
    } catch {
        return null;
    }
};

export const forgetWizardChoices = () => {
    try {
        sessionStorage.removeItem(getKey());
    } catch {
        // nothing was remembered
    }
};
