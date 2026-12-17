import { PointerEventsCheckLevel } from '@testing-library/user-event';
import { render, userEvent as userEventLib } from '../test-utils';
import type { ReactElement } from 'react';
import { screen, waitFor, within } from '@testing-library/react';
import { catalogModelSchema, type CatalogModel } from '@lodex/common';
import { useGenerateSite } from './useGenerateSite';
import { useSiteGeneration } from '../siteGeneration/useSiteGeneration';
import { SiteWizard } from './SiteWizard';
import { useGetAvailableThemes } from '../configTenant/useGetAvailableThemes';
import {
    recallWizardChoices,
    recallWizardDraft,
    rememberWizardChoices,
    rememberWizardDraft,
    type RememberedWizardChoices,
} from './wizardMemory';

// The check reads the computed style of every ancestor on each click: slow in jsdom with MUI
const userEvent = userEventLib.setup({
    pointerEventsCheck: PointerEventsCheckLevel.Never,
});

// injected by vite at build time
// @ts-expect-error TS7017
global.UPLOAD_LIMIT = 1;

jest.mock('./hasTranslation', () => ({
    hasTranslation: (key: string) => key !== 'mc_a_import_help',
}));

const models: CatalogModel[] = [
    {
        id: 'a',
        url: 'http://a.tar',
        loader: 'la',
        doc: 'http://a.doc',
        demo: 'http://a.demo',
        importTypes: ['file', 'url', 'text'],
    },
    {
        id: 'b',
        url: 'http://b.tar',
        loader: 'lb',
        importTypes: ['text'],
    },
    {
        id: 'c',
        url: 'http://c.tar',
        loader: 'lc',
        theme: 'nougat',
        importTypes: ['file', 'url', 'text'],
    },
    {
        id: 'd',
        url: 'http://d.tar',
        loader: 'ld',
        theme: 'missing',
        importTypes: ['file', 'url', 'text'],
    },
    {
        id: 'e',
        url: 'http://e.tar',
        loader: 'le',
        importTypes: ['file', 'url', 'text'],
        launchOrder: [
            { name: 'x', type: 'enrichment', position: 1 },
            { name: 'y', type: 'enrichment', position: 2 },
            { name: 'z', type: 'precomputed', position: 1 },
        ],
    },
    {
        id: 'f',
        url: 'http://f.tar',
        loader: 'zip',
        importTypes: ['file'],
    },
    {
        id: 'g',
        url: 'http://g.tar',
        loader: 'lg',
        importTypes: ['file', 'url', 'text'],
        launchOrder: [
            { name: 'ai', type: 'precomputed', position: 1, aiSearch: true },
        ],
    },
    // no automatic launch: no AI search, its step is not launched
    catalogModelSchema.parse({
        id: 'h',
        url: 'http://h.tar',
        loader: 'lh',
        importTypes: ['file', 'url', 'text'],
        launchEnrichments: false,
        launchOrder: [
            { name: 'ai', type: 'precomputed', position: 1, aiSearch: true },
        ],
    }),
];
const aiSearchModel = models[6];

const themes = [
    {
        value: 'default',
        name: { en: 'System', fr: 'Système' },
        description: { en: 'System theme', fr: 'Thème système' },
    },
    {
        value: 'nougat',
        name: { en: 'Nougat', fr: 'Nougat' },
        description: { en: 'Nougat theme', fr: 'Thème Nougat' },
    },
];

// empty while the loaders load
let mockModels = models;
jest.mock('./useDisplayableModels', () => ({
    useDisplayableModels: () => mockModels,
}));
jest.mock('./useGenerateSite', () => ({ useGenerateSite: jest.fn() }));
jest.mock('../siteGeneration/useSiteGeneration', () => ({
    ...jest.requireActual('../siteGeneration/useSiteGeneration'),
    useSiteGeneration: jest.fn(),
    useImportProgress: () => null,
}));
jest.mock('../configTenant/useGetAvailableThemes', () => ({
    ...jest.requireActual('../configTenant/useGetAvailableThemes'),
    useGetAvailableThemes: jest.fn(),
}));

// hidden: true skips the accessibility check, which reads the computed style of
// every ancestor: slow in jsdom with MUI. getByRole still throws on two matches.
const button = (name: string) =>
    screen.getByRole('button', { name, hidden: true });

// the wizard opens on the welcome: the first step comes after it
const renderStarted = async (ui: ReactElement) => {
    const result = render(ui);
    await userEvent.click(button('site_wizard_start'));
    return result;
};

const selectModel = async (title: string) => {
    await userEvent.click(
        screen.getByRole('radio', { name: title.replace('_title', '_name') }),
    );
};

const goToDataStep = async (title = 'mc_a_title') => {
    await selectModel(title);
    await userEvent.click(button('site_wizard_next'));
};

const typeUrl = async (url: string) => {
    await userEvent.click(screen.getByRole('tab', { name: 'upload_by_url' }));
    await userEvent.type(screen.getByLabelText('use_url'), url);
};

const typeSiteName = async (name: string) => {
    await userEvent.type(screen.getByLabelText('site_wizard_site_name'), name);
};

const goToPersonalizationStep = async (title = 'mc_a_title') => {
    await goToDataStep(title);
    await typeUrl('https://x');
    await userEvent.click(button('site_wizard_next'));
};

// from the personalization step
const generateSite = async () => {
    await userEvent.click(button('site_wizard_next'));
    await userEvent.click(button('site_wizard_generate'));
};

const themeRadio = (name: RegExp) =>
    screen.getByRole('radio', { name, hidden: true });

// each test clicks through several steps of the wizard: some take about 5 s
// on a loaded CI runner, the default timeout
jest.setTimeout(20000);

describe('SiteWizard', () => {
    let generate: jest.Mock;
    let cancelImport: jest.Mock;
    let clearError: jest.Mock;

    beforeEach(() => {
        sessionStorage.clear();
        generate = jest.fn(() => new Promise(() => {}));
        cancelImport = jest.fn();
        clearError = jest.fn();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: false,
            isWaitingForImport: false,
            cancelImport,
            error: null,
        });
        (useGetAvailableThemes as jest.Mock).mockReturnValue({
            data: themes,
            isLoading: false,
            error: null,
        });
        (useSiteGeneration as jest.Mock).mockReturnValue({
            generation: undefined,
        });
    });

    it('opens on the welcome, without the step header nor the steps column', () => {
        render(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_title',
            }),
        ).toBeInTheDocument();
        expect(
            screen.queryByText(/site_wizard_step_of/),
        ).not.toBeInTheDocument();
        expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    });

    it('skips the welcome when reopened, and lands on the data step', async () => {
        // the relaunch of the failed data import stopped it
        (useSiteGeneration as jest.Mock).mockReturnValue({
            generation: { status: 'stopped', runId: 'run-1' },
        });
        rememberWizardChoices({
            runId: 'run-1',
            modelId: 'a',
            tab: 'url',
            url: 'https://x',
            text: '',
            fileNames: [],
            siteName: '',
            siteDescription: '',
            theme: 'default',
            autoPublish: false,
        });
        const onLeave = jest.fn();
        const { rerender } = render(<SiteWizard onLeave={onLeave} />);
        expect(
            screen.getByText('site_wizard_welcome_eyebrow'),
        ).toBeInTheDocument();
        rerender(
            <SiteWizard
                onLeave={onLeave}
                reopen={{ action: 'changeData', count: 1 }}
            />,
        );
        expect(
            screen.queryByText('site_wizard_welcome_eyebrow'),
        ).not.toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
    });

    it('reopens on the same step, with the same choices, after a reload', async () => {
        const { unmount } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        await typeSiteName('Mon site');
        unmount();
        render(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByText('site_wizard_step_of+{"index":3,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('site_wizard_site_name')).toHaveValue(
            'Mon site',
        );
    });

    it('goes back to the data step after a reload that lost the files', async () => {
        rememberWizardDraft({
            index: 2,
            choices: {
                modelId: 'a',
                tab: 'file',
                url: '',
                text: '',
                fileNames: ['data.csv'],
                siteName: '',
                siteDescription: '',
                theme: '',
                autoPublish: false,
            },
        });
        render(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
    });

    it('starts on the first step, the first model chosen, when opened to generate from a model', () => {
        render(<SiteWizard onLeave={jest.fn()} startsOnFirstStep />);
        expect(
            screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'mc_a_name' })).toBeChecked();
    });

    it('starts over, without the draft left in the tab, when opened to generate from a model', async () => {
        const { unmount } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        unmount();
        render(<SiteWizard onLeave={jest.fn()} startsOnFirstStep />);
        expect(
            screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
        ).toBeInTheDocument();
        expect(recallWizardDraft()?.index).toBe(0);
    });

    it('keeps the pasted text out of the draft', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        await userEvent.click(
            screen.getByRole('tab', { name: 'upload_by_text' }),
        );
        await userEvent.type(screen.getByRole('textbox'), 'type:article');
        expect(recallWizardDraft()).toMatchObject({
            index: 1,
            choices: { tab: 'text', text: '' },
        });
    });

    it('goes to the first step once started', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
        ).toBeInTheDocument();
    });

    it('leaves as dismissed from the welcome, without confirmation', async () => {
        const onLeave = jest.fn();
        render(<SiteWizard onLeave={onLeave} />);
        await userEvent.click(button('site_wizard_manual_button'));
        expect(onLeave).toHaveBeenCalledWith('dismissed');
    });

    it('does not retry the themes, even from the theme step: the step falls back without waiting', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        // a new observer would refetch a failed query with its own options
        for (const [options] of (useGetAvailableThemes as jest.Mock).mock
            .calls) {
            expect(options).toEqual(expect.objectContaining({ retry: false }));
        }
    });

    it('displays the title, the steps column and no progress bar on the first step', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_model_title',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(4);
        expect(
            screen.getByRole('listitem', { current: 'step' }),
        ).toHaveTextContent('site_wizard_step_model');
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_previous' }),
        ).not.toBeInTheDocument();
        expect(button('site_wizard_next')).toBeEnabled();
    });

    it('chooses the first model by default and shows its details in an aside', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        expect(screen.getByRole('radio', { name: 'mc_a_name' })).toBeChecked();
        expect(
            within(screen.getByRole('complementary')).getByText('mc_a_title'),
        ).toBeInTheDocument();
    });

    it('goes to the data step once a model is chosen', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await selectModel('mc_a_title');
        expect(button('site_wizard_next')).toBeEnabled();
        await userEvent.click(button('site_wizard_next'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_data_title',
            }),
        ).toBeInTheDocument();
        // the column shows the chosen model under its step
        expect(screen.getByText('mc_a_name')).toBeInTheDocument();
        const aside = within(screen.getByRole('complementary'));
        expect(
            aside.getByText(
                'site_wizard_expected_data_by+{"name":"mc_a_title"}',
            ),
        ).toBeInTheDocument();
        expect(
            aside.getByRole('link', { name: 'site_wizard_documentation_link' }),
        ).toHaveAttribute('href', 'http://a.doc');
        expect(
            aside.getByRole('link', { name: 'site_wizard_demo_link' }),
        ).toHaveAttribute('href', 'http://a.demo');
    });

    it('displays no link for a model without doc nor demo', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep('mc_b_title');
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('hides the tabs and opens the import type of a single-type model', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep('mc_b_title');
        expect(screen.queryByRole('tab')).not.toBeInTheDocument();
        expect(screen.queryByText('upload_drop_file')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('use_url')).not.toBeInTheDocument();
    });

    it('only offers zip files to a model with the zip loader', async () => {
        const { container } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToDataStep('mc_f_title');
        expect(container.querySelector('input[type=file]')).toHaveAttribute(
            'accept',
            '.zip',
        );
    });

    it('displays the translated import help of the model above the input, without an aside when there is no link', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep('mc_b_title');
        expect(screen.getByText('mc_b_import_help')).toBeInTheDocument();
        expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });

    it('displays no import help for a model without one', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        expect(screen.getAllByRole('tab')).toHaveLength(3);
        expect(screen.queryByText('mc_b_import_help')).not.toBeInTheDocument();
    });

    it('goes back to the first step with the model still selected', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        await userEvent.click(button('site_wizard_previous'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'mc_a_name' })).toBeChecked();
        expect(button('site_wizard_next')).toBeEnabled();
    });

    it('resets the inputs when another model is chosen', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        await typeUrl('https://x');
        await userEvent.click(button('site_wizard_previous'));
        await selectModel('mc_b_title');
        await goToDataStep('mc_a_title');
        await userEvent.click(
            screen.getByRole('tab', { name: 'upload_by_url' }),
        );
        expect(screen.getByLabelText('use_url')).toHaveValue('');
    });

    it('goes to the personalization step after the data', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        expect(button('site_wizard_next')).toBeDisabled();
        await typeUrl('https://x');
        expect(button('site_wizard_next')).toBeEnabled();
        await userEvent.click(button('site_wizard_next'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":3,"total":4}'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_personalization_title',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('listitem', { current: 'step' }),
        ).toHaveTextContent('site_wizard_optional');
        // the model and the data are summarized in the column
        expect(screen.getByText('mc_a_name')).toBeInTheDocument();
        expect(screen.getByText('https://x')).toBeInTheDocument();
        expect(screen.getByLabelText('site_wizard_site_name')).toHaveValue('');
        expect(
            screen.getByLabelText('site_wizard_site_description'),
        ).toHaveValue('');
        expect(screen.getByText('site_wizard_theme_title')).toBeInTheDocument();
        expect(screen.getByText('site_wizard_theme_hint')).toBeInTheDocument();
        // everything is optional, the theme being preselected
        expect(button('site_wizard_next')).toBeEnabled();
    });

    it('ends with the publication step, the automatic publication being on', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await userEvent.click(button('site_wizard_next'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":4,"total":4}'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_publish_title',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'site_wizard_publish_auto' }),
        ).toBeChecked();
        expect(button('site_wizard_generate')).toBeEnabled();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_next' }),
        ).not.toBeInTheDocument();
    });

    it('generates the site to publish after checking once asked to', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await userEvent.click(button('site_wizard_next'));
        await userEvent.click(
            screen.getByRole('radio', { name: 'site_wizard_publish_review' }),
        );
        await userEvent.click(button('site_wizard_generate'));
        expect(generate).toHaveBeenCalledWith(
            models[0],
            { type: 'url', url: 'https://x' },
            expect.objectContaining({ autoPublish: false }),
        );
    });

    it('lists every theme and preselects the default one for a model without theme', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        const group = screen.getByRole('radiogroup', {
            name: 'site_wizard_theme_title',
            hidden: true,
        });
        expect(
            within(group)
                .getAllByRole('radio', { hidden: true })
                .map((radio) => (radio as HTMLInputElement).value),
        ).toEqual(['default', 'nougat']);
        expect(themeRadio(/^System/)).toBeChecked();
        expect(
            screen.queryByText('site_wizard_theme_recommended'),
        ).not.toBeInTheDocument();
    });

    it('preselects the theme recommended by the model and tags it', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep('mc_c_title');
        expect(themeRadio(/^Nougat/)).toBeChecked();
        expect(themeRadio(/^Nougat/).closest('label')).toHaveTextContent(
            'site_wizard_theme_recommended',
        );
        expect(themeRadio(/^System/).closest('label')).not.toHaveTextContent(
            'site_wizard_theme_recommended',
        );
    });

    it('preselects the default theme when the recommended one is not available', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep('mc_d_title');
        expect(themeRadio(/^System/)).toBeChecked();
        expect(
            screen.queryByText('site_wizard_theme_recommended'),
        ).not.toBeInTheDocument();
    });

    it('waits for the themes before generating', async () => {
        (useGetAvailableThemes as jest.Mock).mockReturnValue({
            data: undefined,
            isLoading: true,
            error: null,
        });
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        expect(button('site_wizard_next')).toBeDisabled();
    });

    it('generates with the recommended theme when the themes cannot be loaded', async () => {
        (useGetAvailableThemes as jest.Mock).mockReturnValue({
            data: undefined,
            isLoading: false,
            error: new Error('boom'),
        });
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep('mc_c_title');
        expect(
            screen.getByText('site_wizard_themes_error'),
        ).toBeInTheDocument();
        await generateSite();
        expect(generate).toHaveBeenCalledWith(
            models[2],
            { type: 'url', url: 'https://x' },
            {
                siteName: '',
                siteDescription: '',
                theme: 'nougat',
                autoPublish: true,
                aiSearch: false,
            },
        );
    });

    it('keeps the list of themes when a refetch fails after it was loaded', async () => {
        (useGetAvailableThemes as jest.Mock).mockReturnValue({
            data: themes,
            isLoading: false,
            error: new Error('boom'),
        });
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        expect(themeRadio(/^System/)).toBeChecked();
        expect(
            screen.queryByText('site_wizard_themes_error'),
        ).not.toBeInTheDocument();
    });

    it('generates with the default theme when the themes cannot be loaded for a model without theme', async () => {
        (useGetAvailableThemes as jest.Mock).mockReturnValue({
            data: undefined,
            isLoading: false,
            error: new Error('boom'),
        });
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await generateSite();
        expect(generate).toHaveBeenCalledWith(
            models[0],
            { type: 'url', url: 'https://x' },
            {
                siteName: '',
                siteDescription: '',
                theme: 'default',
                autoPublish: true,
                aiSearch: false,
            },
        );
    });

    it('keeps the chosen theme when going back and forth', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await userEvent.click(themeRadio(/^Nougat/));
        await userEvent.click(button('site_wizard_previous'));
        await userEvent.click(button('site_wizard_next'));
        expect(themeRadio(/^Nougat/)).toBeChecked();
    });

    it('preselects the theme of the new model when the model changes', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await userEvent.click(button('site_wizard_previous'));
        await userEvent.click(button('site_wizard_previous'));
        await selectModel('mc_c_title');
        await userEvent.click(button('site_wizard_next'));
        // the inputs of the previous model are reset
        await typeUrl('https://x');
        await userEvent.click(button('site_wizard_next'));
        expect(themeRadio(/^Nougat/)).toBeChecked();
    });

    it('keeps the error while choosing the theme', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        clearError.mockClear();
        await userEvent.click(themeRadio(/^Nougat/));
        expect(clearError).not.toHaveBeenCalled();
    });

    it('keeps the data and the site name when going back and forth', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await typeSiteName('My site');
        await userEvent.click(button('site_wizard_previous'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('use_url')).toHaveValue('https://x');
        await userEvent.click(button('site_wizard_next'));
        expect(screen.getByLabelText('site_wizard_site_name')).toHaveValue(
            'My site',
        );
    });

    it('generates the site with the chosen model, data, name, description and theme, only once', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        await typeSiteName('My site');
        await userEvent.type(
            screen.getByLabelText('site_wizard_site_description'),
            'About my site',
        );
        await userEvent.click(themeRadio(/^Nougat/));
        await generateSite();
        expect(generate).toHaveBeenCalledWith(
            models[0],
            { type: 'url', url: 'https://x' },
            {
                siteName: 'My site',
                siteDescription: 'About my site',
                theme: 'nougat',
                autoPublish: true,
                aiSearch: false,
            },
        );
        await userEvent.click(button('site_wizard_generate'));
        expect(generate).toHaveBeenCalledTimes(1);
    });

    it('displays the steps and hides the navigation while generating', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: true,
            error: null,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        expect(screen.getByText('site_generation_title')).toBeInTheDocument();
        expect(
            screen.getByText('site_generation_step_data'),
        ).toBeInTheDocument();
        // the model name comes from the wizard's choice
        expect(
            screen.getByText('site_generation_step_model+{"name":"mc_a_name"}'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_generation_step_settings'),
        ).toBeInTheDocument();
        // a model without launch order launches nothing
        expect(
            screen.queryByText('site_generation_step_launch'),
        ).not.toBeInTheDocument();
        // the pages counter of the wizard is gone: the steps show progress
        expect(screen.queryByText('1/3')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('tab', { name: 'upload_by_url' }),
        ).not.toBeInTheDocument();
        // it looks like the progress dialog that follows
        expect(
            screen.queryByRole('button', { name: 'site_wizard_leave' }),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_previous' }),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_generate' }),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'site_generation_stop' }),
        ).not.toBeInTheDocument();
    });

    it('announces the launch groups of a model with a launch order, in run order', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep('mc_e_title');
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: true,
            error: null,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByText('site_generation_step_launch'),
        ).toBeInTheDocument();
        // z (precomputed, 1) runs before x (1) and y (2)
        const precomputed = screen.getByText(
            /site_generation_launch_group_precomputed\+.*"current":0,"total":1/,
        );
        const enrichments = screen.getByText(
            /site_generation_launch_group_enrichment\+.*"current":0,"total":2/,
        );
        expect(
            precomputed.compareDocumentPosition(enrichments) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('offers to stop the configuration while the file is sent', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: true,
            uploadProgress: null,
            canCancel: true,
            cancelImport,
            error: null,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.queryByRole('button', { name: 'site_wizard_generate' }),
        ).not.toBeInTheDocument();
        await userEvent.click(button('site_generation_stop'));
        // the same confirmation as the stop of the progress dialog
        expect(
            screen.getByText('site_generation_stop_title'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_generation_stop_description'),
        ).toBeInTheDocument();
        await userEvent.click(button('cancel'));
        await waitFor(() =>
            expect(
                screen.queryByText('site_generation_stop_title'),
            ).not.toBeInTheDocument(),
        );
        expect(cancelImport).not.toHaveBeenCalled();

        await userEvent.click(button('site_generation_stop'));
        await userEvent.click(button('confirm'));
        expect(cancelImport).toHaveBeenCalledTimes(1);
        await waitFor(() =>
            expect(
                screen.queryByText('site_generation_stop_title'),
            ).not.toBeInTheDocument(),
        );
    });

    it('closes the stop confirmation once the upload cannot be stopped anymore', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        const generating = {
            clearError,
            generate,
            isGenerating: true,
            uploadProgress: null,
            canCancel: true,
            cancelImport,
            error: null,
        };
        (useGenerateSite as jest.Mock).mockReturnValue(generating);
        rerender(<SiteWizard onLeave={jest.fn()} />);
        await userEvent.click(button('site_generation_stop'));
        // the import was queued meanwhile
        (useGenerateSite as jest.Mock).mockReturnValue({
            ...generating,
            canCancel: false,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        await waitFor(() =>
            expect(
                screen.queryByText('site_generation_stop_title'),
            ).not.toBeInTheDocument(),
        );
        expect(cancelImport).not.toHaveBeenCalled();
    });

    it('disables the stop button while cancelling', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: true,
            uploadProgress: null,
            canCancel: true,
            isCancelling: true,
            cancelImport,
            error: null,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        expect(button('site_wizard_cancelling')).toBeDisabled();
    });

    it('shows the upload progress of a file on the data step', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: true,
            uploadProgress: 45,
            canCancel: true,
            cancelImport,
            error: null,
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        expect(
            screen.getByText('site_generation_step_data'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_uploading+{"progress":45}'),
        ).toBeInTheDocument();
    });

    it('leaves without confirmation from the first step', async () => {
        const onClose = jest.fn();
        await renderStarted(<SiteWizard onLeave={onClose} />);
        await userEvent.click(button('site_wizard_leave'));
        expect(
            screen.queryByText('site_wizard_cancel_title'),
        ).not.toBeInTheDocument();
        expect(onClose).toHaveBeenCalledWith('cancelled');
    });

    it('leaves as dismissed from the manual link, without confirmation', async () => {
        const onLeave = jest.fn();
        await renderStarted(<SiteWizard onLeave={onLeave} />);
        await userEvent.click(button('site_wizard_manual_link'));
        expect(onLeave).toHaveBeenCalledWith('dismissed');
    });

    it('confirms before leaving from a later step', async () => {
        const onLeave = jest.fn();
        await renderStarted(<SiteWizard onLeave={onLeave} />);
        await goToDataStep();
        await userEvent.click(button('site_wizard_leave'));
        expect(onLeave).not.toHaveBeenCalled();
        await userEvent.click(button('confirm'));
        expect(onLeave).toHaveBeenCalledWith('cancelled');
    });

    it('has no cancel nor manual button at the bottom', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_cancel' }),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'site_wizard_manual_link' }),
        ).not.toBeInTheDocument();
    });

    it('asks for a confirmation before cancelling', async () => {
        const onClose = jest.fn();
        await renderStarted(<SiteWizard onLeave={onClose} />);
        await goToDataStep();
        await userEvent.click(button('site_wizard_leave'));
        expect(
            screen.getByText('site_wizard_cancel_title'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_cancel_description'),
        ).toBeInTheDocument();
        await userEvent.click(button('cancel'));
        await waitFor(() =>
            expect(
                screen.queryByText('site_wizard_cancel_title'),
            ).not.toBeInTheDocument(),
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();

        await userEvent.click(button('site_wizard_leave'));
        await userEvent.click(button('confirm'));
        expect(onClose).toHaveBeenCalledWith('cancelled');
    });

    it('clears the error once the inputs change', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToDataStep();
        clearError.mockClear();
        await typeUrl('https://x');
        expect(clearError).toHaveBeenCalled();
    });

    it('keeps the error while typing the site name or description', async () => {
        await renderStarted(<SiteWizard onLeave={jest.fn()} />);
        await goToPersonalizationStep();
        clearError.mockClear();
        await typeSiteName('My site');
        await userEvent.type(
            screen.getByLabelText('site_wizard_site_description'),
            'About',
        );
        expect(clearError).not.toHaveBeenCalled();
    });

    it('clears the error when closed after a failure, so that it can close', async () => {
        const onClose = jest.fn();
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={onClose} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: false,
            error: 'boom',
        });
        rerender(<SiteWizard onLeave={onClose} />);
        await userEvent.click(button('site_wizard_leave'));
        await userEvent.click(button('confirm'));
        expect(clearError).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
    });

    it('displays the error and keeps the inputs when the generation fails', async () => {
        const onClose = jest.fn();
        generate.mockRejectedValue(new Error('boom'));
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={onClose} />,
        );
        await goToPersonalizationStep();
        await typeSiteName('My site');
        await generateSite();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: false,
            error: 'site_wizard_generation_error+{"error":"boom"}',
        });
        rerender(<SiteWizard onLeave={onClose} />);
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'site_wizard_generation_error+{"error":"boom"}',
        );
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() =>
            expect(button('site_wizard_generate')).toBeEnabled(),
        );
        await userEvent.click(button('site_wizard_previous'));
        expect(screen.getByLabelText('site_wizard_site_name')).toHaveValue(
            'My site',
        );
    });

    it('keeps the error displayed on the data step, where a failed import is fixed', async () => {
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={jest.fn()} />,
        );
        await goToPersonalizationStep();
        (useGenerateSite as jest.Mock).mockReturnValue({
            clearError,
            generate,
            isGenerating: false,
            error: 'boom',
        });
        rerender(<SiteWizard onLeave={jest.fn()} />);
        await userEvent.click(button('site_wizard_previous'));
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('boom');
        await userEvent.click(button('site_wizard_previous'));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('sends the same data again when reopened for a retry of the import', async () => {
        generate.mockResolvedValue(undefined);
        const onClose = jest.fn();
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={onClose} />,
        );
        await goToPersonalizationStep();
        await generateSite();
        await waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
        rerender(
            <SiteWizard
                onLeave={onClose}
                reopen={{ action: 'retryImport', count: 1 }}
            />,
        );
        await waitFor(() => expect(generate).toHaveBeenCalledTimes(2));
        expect(generate.mock.calls[1]).toEqual(generate.mock.calls[0]);
    });

    it('opens on the data step when reopened to change the data', async () => {
        generate.mockResolvedValue(undefined);
        const onClose = jest.fn();
        const { rerender } = await renderStarted(
            <SiteWizard onLeave={onClose} />,
        );
        await goToPersonalizationStep();
        await generateSite();
        await waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
        rerender(
            <SiteWizard
                onLeave={onClose}
                reopen={{ action: 'changeData', count: 1 }}
            />,
        );
        expect(
            screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('use_url')).toHaveValue('https://x');
        expect(generate).toHaveBeenCalledTimes(1);
    });

    describe('with a model offering the AI search', () => {
        const aiSearchSwitch = () =>
            screen.getByRole('checkbox', {
                name: 'site_wizard_ai_search_switch',
                hidden: true,
            });
        const goToAiSearchStep = async () => {
            await goToPersonalizationStep('mc_g_title');
            await userEvent.click(button('site_wizard_next'));
        };
        const stepLabels = () =>
            screen
                .getAllByRole('listitem')
                .map(({ textContent }) => textContent);

        it('asks for the AI search between the personalization and the publication, switched on', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToAiSearchStep();
            const labels = stepLabels();
            expect(labels).toHaveLength(5);
            expect(labels[2]).toContain('site_wizard_step_personalization');
            expect(labels[3]).toContain('site_wizard_ai_search_title');
            expect(labels[4]).toContain('site_wizard_publish_title');
            expect(
                screen.getByText('site_wizard_step_of+{"index":4,"total":5}'),
            ).toBeInTheDocument();
            expect(
                screen.getByRole('heading', {
                    level: 1,
                    name: 'site_wizard_ai_search_title',
                }),
            ).toBeInTheDocument();
            expect(aiSearchSwitch()).toBeChecked();
            expect(button('site_wizard_next')).toBeEnabled();
            await userEvent.click(button('site_wizard_next'));
            expect(
                screen.getByText('site_wizard_step_of+{"index":5,"total":5}'),
            ).toBeInTheDocument();
        });

        it('generates the site with the AI search', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToAiSearchStep();
            await generateSite();
            expect(generate).toHaveBeenCalledWith(
                aiSearchModel,
                { type: 'url', url: 'https://x' },
                expect.objectContaining({ aiSearch: true }),
            );
        });

        it('generates the site without the AI search once switched off', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToAiSearchStep();
            await userEvent.click(aiSearchSwitch());
            await generateSite();
            expect(generate).toHaveBeenCalledWith(
                aiSearchModel,
                { type: 'url', url: 'https://x' },
                expect.objectContaining({ aiSearch: false }),
            );
        });

        it('switches the AI search on again when another model is chosen', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToAiSearchStep();
            await userEvent.click(aiSearchSwitch());
            for (let step = 0; step < 3; step++) {
                await userEvent.click(button('site_wizard_previous'));
            }
            await selectModel('mc_a_title');
            await goToAiSearchStep();
            expect(aiSearchSwitch()).toBeChecked();
        });

        it('recaps the AI search, with a link back to its step', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToAiSearchStep();
            await userEvent.click(button('site_wizard_next'));
            const row = within(screen.getByRole('complementary')).getByText(
                'site_recap_ai_search',
            ).parentElement!;
            expect(within(row).getByText('yes')).toBeInTheDocument();
            await userEvent.click(
                within(row).getByRole('button', {
                    name: 'site_wizard_edit',
                    hidden: true,
                }),
            );
            expect(
                screen.getByRole('heading', {
                    level: 1,
                    name: 'site_wizard_ai_search_title',
                }),
            ).toBeInTheDocument();
        });

        it('switches the AI search on when a draft remembered before it is restored', () => {
            const { aiSearch: _, ...olderChoices } = {
                modelId: 'g',
                tab: 'url' as const,
                url: 'https://x',
                text: '',
                fileNames: [],
                siteName: '',
                siteDescription: '',
                theme: '',
                autoPublish: true,
                aiSearch: false,
            };
            rememberWizardDraft({ index: 3, choices: olderChoices });
            render(<SiteWizard onLeave={jest.fn()} />);
            expect(aiSearchSwitch()).toBeChecked();
        });
    });

    describe('with a model not offering the AI search', () => {
        it.each(['mc_a_title', 'mc_h_title'])(
            'goes from the personalization to the publication, without the AI search (%s)',
            async (title) => {
                await renderStarted(<SiteWizard onLeave={jest.fn()} />);
                await goToPersonalizationStep(title);
                expect(screen.getAllByRole('listitem')).toHaveLength(4);
                await userEvent.click(button('site_wizard_next'));
                expect(
                    screen.getByRole('heading', {
                        level: 1,
                        name: 'site_wizard_publish_title',
                    }),
                ).toBeInTheDocument();
                expect(
                    within(screen.getByRole('complementary')).queryByText(
                        'site_recap_ai_search',
                    ),
                ).not.toBeInTheDocument();
                await userEvent.click(button('site_wizard_generate'));
                expect(generate).toHaveBeenCalledWith(
                    expect.anything(),
                    expect.anything(),
                    expect.objectContaining({ aiSearch: false }),
                );
            },
        );

        it.each([3, 4])(
            'restores on the publication a draft left on step %s by a model that no longer offers it',
            (index) => {
                rememberWizardDraft({
                    index,
                    choices: {
                        modelId: 'h',
                        tab: 'url',
                        url: 'https://x',
                        text: '',
                        fileNames: [],
                        siteName: '',
                        siteDescription: '',
                        theme: '',
                        autoPublish: true,
                        aiSearch: true,
                    },
                });
                render(<SiteWizard onLeave={jest.fn()} />);
                expect(
                    screen.getByText(
                        'site_wizard_step_of+{"index":4,"total":4}',
                    ),
                ).toBeInTheDocument();
                expect(
                    screen.getByRole('heading', {
                        level: 1,
                        name: 'site_wizard_publish_title',
                    }),
                ).toBeInTheDocument();
            },
        );
    });

    describe('while its generation runs', () => {
        const running = {
            status: 'running',
            phase: 'model',
            steps: [],
            runId: 'run-1',
            modelId: 'a',
        };
        const recapOf = () => screen.getByRole('complementary');

        it('follows the generation with the recap of the choices, read only and without the steps column', async () => {
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToPersonalizationStep();
            await typeSiteName('My site');
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            await userEvent.click(button('site_wizard_next'));
            expect(
                screen.getByText('site_generation_title'),
            ).toBeInTheDocument();
            expect(
                screen.getByRole('button', { name: 'site_generation_stop' }),
            ).toBeInTheDocument();
            expect(recapOf()).toHaveTextContent('https://x');
            expect(recapOf()).toHaveTextContent('My site');
            expect(within(recapOf()).queryByRole('button')).toBeNull();
            expect(screen.queryByRole('navigation')).toBeNull();
            expect(
                screen.queryByText('site_wizard_step_of', { exact: false }),
            ).toBeNull();
        });

        it('shows the generation instead of the welcome', () => {
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            render(<SiteWizard onLeave={jest.fn()} />);
            expect(
                screen.getByText('site_generation_title'),
            ).toBeInTheDocument();
            expect(
                screen.queryByText('site_wizard_welcome_eyebrow'),
            ).toBeNull();
        });

        it('recaps the choices kept in the tab after a reload', () => {
            rememberWizardChoices({
                runId: 'run-1',
                modelId: 'a',
                tab: 'file',
                url: '',
                text: '',
                fileNames: ['data.csv'],
                siteName: 'My site',
                siteDescription: '',
                theme: 'nougat',
                autoPublish: true,
            });
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            render(<SiteWizard onLeave={jest.fn()} />);
            expect(recapOf()).toHaveTextContent('data.csv');
            expect(recapOf()).toHaveTextContent('My site');
            expect(recapOf()).toHaveTextContent('Nougat');
            expect(recapOf()).toHaveTextContent(
                'site_wizard_recap_publication_auto',
            );
        });

        it('recaps nothing after a reload without the choices of this generation', () => {
            rememberWizardChoices({
                runId: 'another-run',
                modelId: 'a',
                tab: 'url',
                url: 'https://x',
                text: '',
                fileNames: [],
                siteName: '',
                siteDescription: '',
                theme: 'default',
                autoPublish: false,
            });
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            render(<SiteWizard onLeave={jest.fn()} />);
            expect(
                screen.getByText('site_generation_title'),
            ).toBeInTheDocument();
            expect(screen.queryByRole('complementary')).toBeNull();
        });

        it('stays on the upload until the generation it sent shows, without the last step in between', async () => {
            generate.mockResolvedValue('run-1');
            const { rerender } = await renderStarted(
                <SiteWizard onLeave={jest.fn()} />,
            );
            await goToPersonalizationStep();
            await generateSite();
            await waitFor(() => expect(recallWizardChoices()).not.toBeNull());
            // the generation is not known yet
            expect(
                screen.getByText('site_generation_title'),
            ).toBeInTheDocument();
            expect(
                screen.queryByRole('button', { name: 'site_wizard_generate' }),
            ).toBeNull();
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            rerender(<SiteWizard onLeave={jest.fn()} />);
            expect(
                screen.getByRole('button', { name: 'site_generation_stop' }),
            ).toBeInTheDocument();
        });

        it('tells the site is generated, and closes', async () => {
            const onSuccessClose = jest.fn();
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: running,
            });
            const { rerender } = render(
                <SiteWizard
                    onLeave={jest.fn()}
                    onSuccessClose={onSuccessClose}
                />,
            );
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: { ...running, status: 'done' },
            });
            rerender(
                <SiteWizard
                    onLeave={jest.fn()}
                    onSuccessClose={onSuccessClose}
                />,
            );
            expect(
                screen.getByText('site_generation_configured_title'),
            ).toBeInTheDocument();
            await userEvent.click(button('site_wizard_success_admin'));
            expect(onSuccessClose).toHaveBeenCalled();
        });
    });

    describe('after a reload, the choices of the failed generation', () => {
        beforeEach(() => {
            // the relaunch of the failed data import stopped it
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: { status: 'stopped', runId: 'run-1' },
            });
        });

        const remembered: RememberedWizardChoices = {
            runId: 'run-1',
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

        it('are remembered once the upload is queued, without the files', async () => {
            generate.mockResolvedValue('run-1');
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToPersonalizationStep();
            await generateSite();
            await waitFor(() => expect(recallWizardChoices()).not.toBeNull());
            expect(recallWizardChoices()).toEqual({
                runId: 'run-1',
                modelId: 'a',
                tab: 'url',
                url: 'https://x',
                text: '',
                fileNames: [],
                siteName: '',
                siteDescription: '',
                theme: 'default',
                autoPublish: true,
                aiSearch: true,
            });
        });

        it('are forgotten once the wizard is cancelled', async () => {
            rememberWizardChoices(remembered);
            await renderStarted(<SiteWizard onLeave={jest.fn()} />);
            await goToDataStep();
            await userEvent.click(button('site_wizard_leave'));
            await userEvent.click(button('confirm'));
            expect(recallWizardChoices()).toBeNull();
        });

        it('fill the data step when reopened to change the data', async () => {
            rememberWizardChoices({
                ...remembered,
                tab: 'url',
                url: 'https://x',
                text: '',
            });
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'changeData', count: 1 }}
                />,
            );
            expect(
                screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
            ).toBeInTheDocument();
            expect(screen.getByLabelText('use_url')).toHaveValue('https://x');
            await userEvent.click(button('site_wizard_next'));
            expect(screen.getByLabelText('site_wizard_site_name')).toHaveValue(
                'My site',
            );
        });

        it('are sent again when reopened for a retry of the import', async () => {
            rememberWizardChoices(remembered);
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'retryImport', count: 1 }}
                />,
            );
            await waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
            expect(generate).toHaveBeenCalledWith(
                models[0],
                { type: 'text', text: 'type:article' },
                {
                    siteName: 'My site',
                    siteDescription: 'About it',
                    theme: 'nougat',
                    autoPublish: true,
                    aiSearch: false,
                },
            );
        });

        it('stay on the data step when their retry fails', async () => {
            generate.mockRejectedValue(new Error('refused'));
            rememberWizardChoices({
                ...remembered,
                tab: 'url',
                url: 'https://x',
                text: '',
            });
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'retryImport', count: 1 }}
                />,
            );
            await waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
            expect(
                screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
            ).toBeInTheDocument();
            expect(screen.getByLabelText('use_url')).toHaveValue('https://x');
        });

        it('ask to select the files again when reopened for a retry of a file import', async () => {
            rememberWizardChoices({
                ...remembered,
                tab: 'file',
                text: '',
                fileNames: ['a.csv', 'b.csv'],
            });
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'retryImport', count: 1 }}
                />,
            );
            expect(
                screen.getByText('site_wizard_step_of+{"index":2,"total":4}'),
            ).toBeInTheDocument();
            expect(
                screen.getByText(
                    'site_wizard_select_files_again+{"files":"a.csv, b.csv"}',
                ),
            ).toBeInTheDocument();
            expect(generate).not.toHaveBeenCalled();
        });

        it('are not sent again for another generation', async () => {
            // left by a generation stopped from another tab
            rememberWizardChoices({ ...remembered, runId: 'run-0' });
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'retryImport', count: 1 }}
                />,
            );
            expect(
                screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
            ).toBeInTheDocument();
            expect(generate).not.toHaveBeenCalled();
        });

        it('are not restored once their model left the catalog', async () => {
            rememberWizardChoices({ ...remembered, modelId: 'gone' });
            render(
                <SiteWizard
                    onLeave={jest.fn()}
                    reopen={{ action: 'changeData', count: 1 }}
                />,
            );
            expect(
                screen.getByText('site_wizard_step_of+{"index":1,"total":4}'),
            ).toBeInTheDocument();
            // no model selected: the wizard cannot go on without one
            expect(button('site_wizard_next')).toBeDisabled();
        });

        it('are sent again once the models are loaded, only once', async () => {
            generate.mockResolvedValue(undefined);
            rememberWizardChoices(remembered);
            mockModels = [];
            try {
                const reopen = { action: 'retryImport' as const, count: 1 };
                const wizard = (
                    <SiteWizard onLeave={jest.fn()} reopen={reopen} />
                );
                const { rerender } = render(wizard);
                expect(generate).not.toHaveBeenCalled();
                mockModels = models;
                rerender(wizard);
                await waitFor(() => expect(generate).toHaveBeenCalledTimes(1));
                // the catalog emptied and back: the same reopen is not sent again
                mockModels = [];
                rerender(wizard);
                mockModels = models;
                rerender(wizard);
                expect(generate).toHaveBeenCalledTimes(1);
            } finally {
                mockModels = models;
            }
        });
    });
});
