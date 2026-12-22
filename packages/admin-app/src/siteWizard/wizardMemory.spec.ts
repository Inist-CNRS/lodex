import {
    forgetWizardChoices,
    recallWizardChoices,
    rememberWizardChoices,
    type RememberedWizardChoices,
} from './wizardMemory';

const choices: RememberedWizardChoices = {
    modelId: 'a',
    tab: 'text',
    url: '',
    text: 'type:article',
    fileNames: [],
    siteName: 'My site',
    siteDescription: 'About it',
    theme: 'nougat',
    autoPublish: true,
};

describe('wizardMemory', () => {
    beforeEach(() => {
        sessionStorage.clear();
    });

    it('recalls the remembered choices until forgotten', () => {
        expect(recallWizardChoices()).toBeNull();

        rememberWizardChoices(choices);
        expect(recallWizardChoices()).toEqual(choices);

        forgetWizardChoices();
        expect(recallWizardChoices()).toBeNull();
    });

    it('remembers the choices per instance', () => {
        sessionStorage.setItem('lodex-tenant', 'one');
        rememberWizardChoices(choices);

        sessionStorage.setItem('lodex-tenant', 'two');
        expect(recallWizardChoices()).toBeNull();

        sessionStorage.setItem('lodex-tenant', 'one');
        expect(recallWizardChoices()).toEqual(choices);
    });

    it('ignores choices it cannot read', () => {
        rememberWizardChoices(choices);
        const key = Object.keys(sessionStorage).find((name) =>
            name.startsWith('lodex-site-wizard-choices'),
        )!;
        sessionStorage.setItem(key, '{not json');

        expect(recallWizardChoices()).toBeNull();
    });

    it('remembers whether the AI search is added', () => {
        rememberWizardChoices({ ...choices, aiSearch: false });
        expect(recallWizardChoices()).toEqual({ ...choices, aiSearch: false });
    });
});
