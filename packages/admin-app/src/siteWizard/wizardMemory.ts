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
    // absent from the choices remembered before the AI search was offered
    aiSearch?: boolean;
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

// the wizard in progress, before any generation: a reload reopens it on the
// same step. Files are lost, only their names are kept
export type WizardDraft = {
    index: number;
    choices: RememberedWizardChoices;
};

const getDraftKey = () => getTenantKey('lodex-site-wizard-draft');

export const rememberWizardDraft = (draft: WizardDraft) => {
    try {
        sessionStorage.setItem(getDraftKey(), JSON.stringify(draft));
    } catch {
        // without storage, a reload starts over
    }
};

export const recallWizardDraft = (): WizardDraft | null => {
    try {
        return JSON.parse(sessionStorage.getItem(getDraftKey()) ?? 'null');
    } catch {
        return null;
    }
};

export const forgetWizardDraft = () => {
    try {
        sessionStorage.removeItem(getDraftKey());
    } catch {
        // nothing was remembered
    }
};
