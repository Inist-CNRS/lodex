import fs from 'fs';
import { resolve } from 'path';
import type { ReactNode } from 'react';
import CSV from 'csv-string';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient } from '@tanstack/react-query';
import { MemoryRouter, Route, useLocation } from 'react-router-dom';
import { toast, type SiteGenerationView } from '@lodex/common';
import { LOAD_FIELD } from '@lodex/frontend-common/fields/reducer';
import { loginSuccess } from '@lodex/frontend-common/user/reducer';
import {
    I18NComponent,
    I18NContext,
} from '@lodex/frontend-common/i18n/I18NContext';
import { getStore, Wrapper } from '../test-utils';
import {
    getSiteGeneration,
    relaunchSiteGeneration,
    stopSiteGeneration,
} from '../api/siteGeneration';
import { LOAD_ENRICHMENTS } from '../enrichment';
import { LOAD_PRECOMPUTED } from '../precomputed';
import { LOAD_PARSING_RESULT } from '../parsing';
import { LOAD_PUBLICATION } from '../publication';
import { LOAD_SUBRESOURCES } from '../subresource';
import { SITE_MODEL_QUERY_KEY } from '../upload/useSiteModel';
import { hasTranslation } from '../siteWizard/hasTranslation';
import {
    recallWizardChoices,
    rememberWizardChoices,
} from '../siteWizard/wizardMemory';
import { SITE_WIZARD_PATH } from '../siteWizard/paths';
import { SiteGenerationContent } from './SiteGenerationContent';
import { SiteGenerationDialog } from './SiteGenerationDialog';
import { useGenerationDisplay } from './useGenerationDisplay';
import { SiteGenerationSteps } from './SiteGenerationSteps';
import {
    getRefetchInterval,
    SITE_GENERATION_QUERY_KEY,
} from './useSiteGeneration';

jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));
jest.mock('../api/siteGeneration', () => ({
    getSiteGeneration: jest.fn(),
    relaunchSiteGeneration: jest.fn(),
    stopSiteGeneration: jest.fn(),
}));
// the handlers of the events pushed by the server, by event name
const mockSocketHandlers = new Map<string, (data: unknown) => void>();
const mockSocket = {
    on: jest.fn((event: string, handler: (data: unknown) => void) =>
        mockSocketHandlers.set(event, handler),
    ),
    disconnect: jest.fn(),
};
jest.mock('socket.io-client', () => ({ io: jest.fn(() => mockSocket) }));
// a canvas animation, which jsdom does not draw
jest.mock('./Fireworks', () => ({
    Fireworks: () => <div data-testid="fireworks" />,
}));
const onSuccessClose = jest.fn();
jest.mock('../siteWizard/hasTranslation', () => ({
    hasTranslation: jest.fn(() => false),
}));

// the real French phrases, to check the texts of the mock-up
const frenchPhrases: Record<string, string> = Object.fromEntries(
    (
        CSV.parse(
            fs.readFileSync(
                resolve(
                    __dirname,
                    '../../../../src/app/custom/translations.tsv',
                ),
                'utf8',
            ),
            '\t',
            '"',
        ) as unknown as string[][]
    ).map(([key, , french]) => [key, french]),
);

const French = ({ children }: { children: ReactNode }) => (
    <I18NComponent locale="fr" phrases={frenchPhrases} setLanguage={() => {}}>
        {children}
    </I18NComponent>
);

// fr formats the numbers with narrow no-break spaces
const normalize = (text: string | null) =>
    (text ?? '').replace(/\s+/g, ' ').trim();
// the deepest element whose whole text is the expected one
const byText = (expected: string) => (_: string, element: Element | null) =>
    !!element &&
    normalize(element.textContent) === expected &&
    Array.from(element.children).every(
        (child) => normalize(child.textContent) !== expected,
    );

const counter = (total: number, done = 0, error = 0) => ({
    done,
    total,
    error,
});

const waitingSteps = (
    type: 'enrichment' | 'precomputed',
    count: number,
    position = (index: number) => index + 1,
) =>
    Array.from({ length: count }, (_, index) => ({
        name: `${type}${index + 1}`,
        type,
        position: position(index),
        state: 'waiting' as const,
    }));

const buildGeneration = (
    overrides: Partial<SiteGenerationView> = {},
): SiteGenerationView => ({
    status: 'running',
    phase: 'model',
    steps: [],
    modelId: 'hal2lodex',
    importedLines: 13483,
    settings: { siteName: true, siteDescription: true },
    launch: {
        enrichment: counter(7),
        precomputed: counter(3),
    },
    ...overrides,
});

const LocationDisplay = () => {
    const location = useLocation();
    return (
        <div data-testid="location" data-search={location.search}>
            {location.pathname}
        </div>
    );
};

// the page of the wizard, which follows the generation of the wizard as the
// dialog follows a data add
const WizardPage = () => {
    const display = useGenerationDisplay('wizard');
    return display.generation && (display.isOpen || display.isSuccess) ? (
        <SiteGenerationContent
            generation={display.generation}
            isSuccess={display.isSuccess}
            onSuccessClose={() => {
                display.closeSuccess();
                onSuccessClose();
            }}
            onHold={display.hold}
        />
    ) : null;
};

const RELOADS = [
    LOAD_FIELD,
    LOAD_PUBLICATION,
    LOAD_SUBRESOURCES,
    LOAD_ENRICHMENTS,
    LOAD_PRECOMPUTED,
    LOAD_PARSING_RESULT,
];

describe('SiteGenerationDialog', () => {
    let dispatched: string[];
    let client: QueryClient;

    const renderDialog = (
        generation: SiteGenerationView | null,
        {
            isLoggedIn = true,
            translate,
            french = false,
            withWizardPage = true,
            entry = '/',
        }: {
            isLoggedIn?: boolean;
            translate?: (label: string, options?: unknown) => string;
            french?: boolean;
            withWizardPage?: boolean;
            entry?: string;
        } = {},
    ) => {
        (getSiteGeneration as jest.Mock).mockResolvedValue({ generation });
        const store = getStore();
        const login = () =>
            store.dispatch(loginSuccess({ token: 'token', role: 'admin' }));
        if (isLoggedIn) {
            login();
        }
        jest.spyOn(store, 'dispatch').mockImplementation((action) => {
            dispatched.push(action.type);
            return action;
        });
        const withI18N = (children: ReactNode) => {
            if (french) {
                return <French>{children}</French>;
            }
            if (translate) {
                return (
                    <I18NContext.Provider
                        value={{
                            translate,
                            locale: 'en',
                            setLanguage: () => {},
                        }}
                    >
                        {children}
                    </I18NContext.Provider>
                );
            }
            return children;
        };
        const result = render(
            <MemoryRouter initialEntries={[entry]}>
                <SiteGenerationDialog />
                {withWizardPage && (
                    <Route path={SITE_WIZARD_PATH}>
                        <WizardPage />
                    </Route>
                )}
                <LocationDisplay />
            </MemoryRouter>,
            {
                wrapper: ({ children }) => (
                    <Wrapper store={store} client={client}>
                        {withI18N(children)}
                    </Wrapper>
                ),
            },
        );
        return {
            ...result,
            login: () => {
                (store.dispatch as jest.Mock).mockRestore();
                act(() => {
                    login();
                });
            },
        };
    };

    const changeGeneration = async (generation: SiteGenerationView | null) => {
        (getSiteGeneration as jest.Mock).mockResolvedValue({ generation });
        await client.invalidateQueries({ queryKey: SITE_GENERATION_QUERY_KEY });
    };

    beforeEach(() => {
        jest.clearAllMocks();
        mockSocketHandlers.clear();
        (hasTranslation as jest.Mock).mockReturnValue(false);
        // the store persists the logged-in user in the local storage
        window.localStorage.clear();
        window.sessionStorage.clear();
        dispatched = [];
        client = new QueryClient({
            // the hook sets its own retry: retry at once in tests
            defaultOptions: { queries: { retry: false, retryDelay: 0 } },
        });
        (relaunchSiteGeneration as jest.Mock).mockResolvedValue(undefined);
        (stopSiteGeneration as jest.Mock).mockResolvedValue(undefined);
    });

    it.each([
        ['null', null],
        ['done', buildGeneration({ status: 'done', phase: 'launch' })],
        ['stopped', buildGeneration({ status: 'stopped' })],
    ])('shows nothing for %s', async (_name, generation) => {
        renderDialog(generation);
        await waitFor(() => expect(getSiteGeneration).toHaveBeenCalled());
        await waitFor(() =>
            expect(
                client.isFetching({ queryKey: SITE_GENERATION_QUERY_KEY }),
            ).toBe(0),
        );
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(dispatched).not.toContain(LOAD_FIELD);
    });

    it('follows a generation of the wizard on its page, without popup', async () => {
        renderDialog(buildGeneration(), { withWizardPage: false });
        await waitFor(() =>
            expect(screen.getByTestId('location')).toHaveTextContent(
                '/site-wizard',
            ),
        );
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.queryByText('site_generation_title')).toBeNull();
    });

    it('shows nothing on the page of the wizard, which follows its generation', async () => {
        renderDialog(buildGeneration(), {
            withWizardPage: false,
            entry: '/site-wizard',
        });
        await waitFor(() => expect(getSiteGeneration).toHaveBeenCalled());
        // let the query tell its data
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.queryByText('site_generation_title')).toBeNull();
    });

    it('shows a data add in a popup, where the admin is', async () => {
        renderDialog(buildGeneration({ kind: 'addData', modelId: undefined }), {
            withWizardPage: false,
            entry: '/data/existing',
        });
        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('site_generation_title');
        expect(screen.getByTestId('location')).toHaveTextContent(
            '/data/existing',
        );
    });

    it('shows every step of a running generation as in the mock-up', async () => {
        (hasTranslation as jest.Mock).mockImplementation(
            (key: string) => !!frenchPhrases[key],
        );
        renderDialog(
            buildGeneration({
                steps: [
                    ...waitingSteps('precomputed', 3, () => 1),
                    ...waitingSteps('enrichment', 7),
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText('Génération du site en cours…'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(/^La génération peut prendre du temps/),
        ).toBeInTheDocument();
        // the steps show the progress: no pages counter as in the wizard
        expect(screen.queryByText('2/4')).not.toBeInTheDocument();
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        expect(screen.getAllByLabelText('Terminé')).toHaveLength(1);
        expect(screen.getAllByLabelText('En cours')).toHaveLength(1);
        expect(
            screen.getByText('Import du jeu de données'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(byText('13 483 lignes importées')),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Import du modèle HAL2LODEX'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Import du modèle, des enrichissements et des précalculs',
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Paramétrage du site')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Configuration du nom, de la description et du thème du site',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Lancement des enrichissements et précalculs'),
        ).toBeInTheDocument();
        expect(screen.getByText('Lancement de')).toBeInTheDocument();
        expect(screen.getByText(byText('Précalculs 0/3'))).toBeInTheDocument();
        expect(
            screen.getByText(byText('Enrichissements 0/7')),
        ).toBeInTheDocument();
        expect(screen.queryByText('Réessayer')).toBeNull();
        expect(screen.getByText('Arrêter la génération')).toBeInTheDocument();
    });

    it('tells which launch steps are tried again, and why', async () => {
        renderDialog(
            buildGeneration({
                phase: 'launch',
                steps: [
                    {
                        name: 'Auteurs',
                        type: 'enrichment',
                        position: 1,
                        state: 'running',
                        retry: { attempt: 2, max: 3, message: 'timeout' },
                    },
                    {
                        name: 'Résumé',
                        type: 'enrichment',
                        position: 1,
                        state: 'running',
                    },
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText(
                byText(
                    'Enrichissement 1 (Auteurs) : nouvelle tentative (2/3) - timeout',
                ),
            ),
        ).toBeInTheDocument();
        expect(screen.queryByText(/Résumé\) : nouvelle tentative/)).toBeNull();
    });

    it('names the launch steps running now, but not those tried again', async () => {
        renderDialog(
            buildGeneration({
                phase: 'launch',
                steps: [
                    {
                        name: 'Auteurs',
                        type: 'enrichment',
                        position: 1,
                        state: 'running',
                        retry: { attempt: 2, max: 3 },
                    },
                    {
                        name: 'Résumé',
                        type: 'enrichment',
                        position: 1,
                        state: 'running',
                    },
                    {
                        name: 'Cluster',
                        type: 'precomputed',
                        position: 1,
                        state: 'running',
                    },
                    {
                        name: 'Rameau',
                        type: 'enrichment',
                        position: 2,
                        state: 'waiting',
                    },
                ],
            }),
            { french: true },
        );
        // next to the counter of their group
        expect(
            (await screen.findByText('En cours : Enrichissement 2')).closest(
                'li',
            ),
        ).toHaveTextContent(/Enrichissements 2\/3/);
        expect(
            screen.getByText('En cours : Précalcul 1').closest('li'),
        ).toHaveTextContent(/Précalcul 1\/1/);
    });

    it('names no launch step once the launch is over', async () => {
        renderDialog(
            buildGeneration({
                status: 'publishing',
                phase: 'launch',
                publication: { state: 'running' },
                steps: [
                    {
                        name: 'Résumé',
                        type: 'enrichment',
                        position: 1,
                        state: 'done',
                    },
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText('Publication du site'),
        ).toBeInTheDocument();
        expect(screen.queryByText(/En cours/)).toBeNull();
    });

    it('names the model with its short name when it has one', async () => {
        (hasTranslation as jest.Mock).mockImplementation(
            (key: string) => key === 'mc_hal2lodex_name',
        );
        renderDialog(buildGeneration());
        expect(
            await screen.findByText(
                'site_generation_step_model+{"name":"mc_hal2lodex_name"}',
            ),
        ).toBeInTheDocument();
    });

    it('names a model without a short name by its id', async () => {
        (hasTranslation as jest.Mock).mockImplementation(
            (key: string) => !!frenchPhrases[key],
        );
        renderDialog(buildGeneration({ modelId: 'my-model' }), {
            french: true,
        });
        expect(
            await screen.findByText('Import du modèle my-model'),
        ).toBeInTheDocument();
    });

    it('shows the launch in error with its counters', async () => {
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'launch',
                launch: {
                    enrichment: counter(3, 2, 1),
                    precomputed: counter(1, 1),
                },
                steps: [
                    {
                        name: 'clusterRameau',
                        type: 'precomputed',
                        position: 1,
                        state: 'done',
                    },
                    {
                        name: 'xml',
                        type: 'enrichment',
                        position: 2,
                        state: 'done',
                    },
                    {
                        name: 'resume',
                        type: 'enrichment',
                        position: 3,
                        state: 'done',
                    },
                    {
                        name: 'lienHAL',
                        type: 'enrichment',
                        position: 4,
                        state: 'error',
                        message: 'precomputed_no_response',
                    },
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText(
                // a step in error was launched: the count does not go back
                byText('Enrichissements 3/3 - 1 enrichissement en erreur'),
            ),
        ).toBeInTheDocument();
        expect(screen.getByText(byText('Précalcul 1/1'))).toBeInTheDocument();
        expect(screen.getAllByLabelText('Terminé')).toHaveLength(3);
        expect(
            screen.getByText(/^Enrichissement 3 \(lienHAL\) — /),
        ).toBeInTheDocument();
        expect(screen.getByText('Réessayer')).toBeInTheDocument();
    });

    const THESES_STEPS: SiteGenerationView['steps'] = [
        {
            name: 'xml',
            type: 'enrichment',
            position: 2,
            state: 'done',
        },
        {
            name: 'resume',
            type: 'enrichment',
            position: 3,
            state: 'running',
        },
        {
            name: 'lienHAL',
            type: 'enrichment',
            position: 4,
            state: 'waiting',
        },
        {
            name: 'clusterRameau',
            type: 'precomputed',
            position: 1,
            state: 'done',
        },
    ];

    // a label of the theses-fr model for its enrichment resume
    const withResumeLabel = () => {
        const key = 'mc_theses-fr_enrichment_resume';
        (hasTranslation as jest.Mock).mockImplementation(
            (asked: string) => asked === key,
        );
        frenchPhrases[key] = 'Résumé';
        return () => {
            delete frenchPhrases[key];
        };
    };

    it('shows the precomputation of theses-fr before its enrichments, the running one counted', async () => {
        renderDialog(
            buildGeneration({
                phase: 'launch',
                modelId: 'theses-fr',
                steps: THESES_STEPS,
            }),
            { french: true },
        );
        const precomputed = await screen.findByText(byText('Précalcul 1/1'));
        const enrichments = screen.getByText(byText('Enrichissements 2/3'));
        expect(
            precomputed.compareDocumentPosition(enrichments) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
            screen.getByText('En cours : Enrichissement 2'),
        ).toBeInTheDocument();
        expect(screen.queryByText(/resume/)).toBeNull();
    });

    it('names a launch step with its label for the model', async () => {
        const removeLabel = withResumeLabel();
        try {
            renderDialog(
                buildGeneration({
                    phase: 'launch',
                    modelId: 'theses-fr',
                    steps: THESES_STEPS,
                }),
                { french: true },
            );
            expect(
                await screen.findByText('En cours : Résumé'),
            ).toBeInTheDocument();
        } finally {
            removeLabel();
        }
    });

    it('names the AI search step with its own label, whatever its name', async () => {
        renderDialog(
            buildGeneration({
                phase: 'launch',
                modelId: 'theses-fr',
                steps: [
                    ...THESES_STEPS,
                    {
                        name: 'whatever',
                        type: 'precomputed',
                        position: 4,
                        state: 'running',
                        role: 'aiSearch',
                    },
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText(/En cours : .*Recherche IA/),
        ).toBeInTheDocument();
        expect(screen.queryByText(/Précalcul 2/)).toBeNull();
    });

    it('names a launch step of a data add with the label of its model', async () => {
        const removeLabel = withResumeLabel();
        try {
            renderDialog(
                buildGeneration({
                    kind: 'addData',
                    modelId: 'theses-fr',
                    settings: undefined,
                    phase: 'launch',
                    steps: THESES_STEPS,
                }),
                { french: true },
            );
            expect(
                await screen.findByText('En cours : Résumé'),
            ).toBeInTheDocument();
            expect(screen.queryByText(/Import du modèle/)).toBeNull();
        } finally {
            removeLabel();
        }
    });

    it('falls back on the rank for a data add without model id', async () => {
        renderDialog(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                settings: undefined,
                phase: 'launch',
                steps: THESES_STEPS,
            }),
            { french: true },
        );
        expect(
            await screen.findByText('En cours : Enrichissement 2'),
        ).toBeInTheDocument();
    });

    it('gives the technical name of a launch step in error or tried again', async () => {
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'launch',
                modelId: 'theses-fr',
                steps: [
                    {
                        name: 'xml',
                        type: 'enrichment',
                        position: 1,
                        state: 'done',
                    },
                    {
                        name: 'resume',
                        type: 'enrichment',
                        position: 2,
                        state: 'running',
                        retry: { attempt: 1, max: 3 },
                    },
                    {
                        name: 'lienHAL',
                        type: 'enrichment',
                        position: 3,
                        state: 'error',
                        message: 'precomputed_no_response',
                    },
                ],
            }),
            { french: true },
        );
        expect(
            await screen.findByText(/^Enrichissement 3 \(lienHAL\) — /),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                byText('Enrichissement 2 (resume) : nouvelle tentative (1/3)'),
            ),
        ).toBeInTheDocument();
    });

    it('tells a step tried again under the line of its group', async () => {
        renderDialog(
            buildGeneration({
                phase: 'launch',
                steps: [
                    {
                        name: 'clusterRameau',
                        type: 'precomputed',
                        position: 1,
                        state: 'running',
                        retry: { attempt: 1, max: 3 },
                    },
                    {
                        name: 'xml',
                        type: 'enrichment',
                        position: 2,
                        state: 'waiting',
                    },
                ],
            }),
            { french: true },
        );
        const retry = await screen.findByText(
            byText('Précalcul 1 (clusterRameau) : nouvelle tentative (1/3)'),
        );
        const enrichments = screen.getByText(byText('Enrichissement 0/1'));
        expect(
            retry.compareDocumentPosition(enrichments) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('shows no launch line for a type without steps', async () => {
        renderDialog(
            buildGeneration({
                steps: waitingSteps('enrichment', 2),
                launch: {
                    enrichment: counter(2),
                    precomputed: counter(0),
                },
            }),
            { french: true },
        );
        expect(
            await screen.findByText(byText('Enrichissements 0/2')),
        ).toBeInTheDocument();
        expect(screen.queryByText(/^Précalculs? \d+\/\d+/)).toBeNull();
    });

    it.each([
        [
            { siteName: true, siteDescription: false },
            'Configuration du nom et du thème du site',
        ],
        [
            { siteName: false, siteDescription: true },
            'Configuration de la description et du thème du site',
        ],
        [
            { siteName: false, siteDescription: false },
            'Configuration du thème du site',
        ],
    ])('describes the settings %j', async (settings, description) => {
        renderDialog(buildGeneration({ settings }), { french: true });
        expect(await screen.findByText(description)).toBeInTheDocument();
    });

    it('shows the translated error of the data import', async () => {
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'data',
                importedLines: undefined,
                message: 'import_failed',
            }),
            { french: true },
        );
        expect(
            await screen.findByText("L'import des données a échoué."),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('En échec')).toBeInTheDocument();
    });

    it('hides the technical detail of a failed data import behind an arrow', async () => {
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'data',
                message: 'import_error_source_unavailable',
                detail: 'Maintenance en cours',
            }),
        );
        expect(
            await screen.findByText('import_error_source_unavailable'),
        ).toBeInTheDocument();
        expect(screen.getByText('Maintenance en cours')).not.toBeVisible();
        await userEvent.click(
            screen.getByRole('button', { name: 'error_detail' }),
        );
        expect(screen.getByText('Maintenance en cours')).toBeVisible();
    });

    it('scrolls to the step in error, so that its retry is on screen', async () => {
        const scrollIntoView = jest.fn();
        Element.prototype.scrollIntoView = scrollIntoView;
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'data',
                message: 'import_failed',
            }),
        );
        const retry = await screen.findByText('site_generation_retry');
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(scrollIntoView.mock.contexts[0]).toContainElement(retry);
        // @ts-expect-error jsdom has no scrollIntoView
        delete Element.prototype.scrollIntoView;
    });

    it.each(['import_failed', 'import_error_source_timeout'])(
        'relaunches and reopens the wizard on a retry of the data import (%s)',
        async (message) => {
            renderDialog(
                buildGeneration({
                    status: 'error',
                    phase: 'data',
                    message,
                }),
            );
            await userEvent.click(
                await screen.findByText('site_generation_retry'),
            );
            await waitFor(() =>
                expect(screen.getByTestId('location')).toHaveAttribute(
                    'data-search',
                    '?reopenSiteWizard=retryImport',
                ),
            );
            expect(relaunchSiteGeneration).toHaveBeenCalled();
            expect(screen.getByTestId('location')).toHaveTextContent(
                '/site-wizard',
            );
        },
    );

    it.each([
        'import_error_no_line',
        'import_error_invalid_query',
        'import_error_source_not_found',
        'import_error_invalid_format',
        'import_error_loader',
    ])(
        'offers to change the data on %s: the same data would fail again',
        async (message) => {
            renderDialog(
                buildGeneration({
                    status: 'error',
                    phase: 'data',
                    message,
                }),
            );
            expect(
                screen.queryByText('site_generation_retry'),
            ).not.toBeInTheDocument();
            await userEvent.click(
                await screen.findByText('site_generation_change_data'),
            );
            await waitFor(() =>
                expect(screen.getByTestId('location')).toHaveAttribute(
                    'data-search',
                    '?reopenSiteWizard=changeData',
                ),
            );
            expect(relaunchSiteGeneration).toHaveBeenCalled();
        },
    );

    it('stays on screen until the wizard takes over: the stop of the data import is pushed before the relaunch answers', async () => {
        let finishRelaunch = () => {};
        (relaunchSiteGeneration as jest.Mock).mockReturnValue(
            new Promise<void>((resolve) => {
                finishRelaunch = resolve;
            }),
        );
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'data',
                message: 'import_error_no_line',
            }),
        );
        await userEvent.click(
            await screen.findByText('site_generation_change_data'),
        );
        await changeGeneration(
            buildGeneration({ status: 'stopped', phase: 'data' }),
        );
        // let the query tell its new data
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(
            screen.getByText('site_generation_change_data'),
        ).toBeInTheDocument();
        expect(screen.getByTestId('location')).toHaveAttribute(
            'data-search',
            '',
        );

        await act(async () => finishRelaunch());
        await waitFor(() =>
            expect(
                screen.queryByText('site_generation_change_data'),
            ).not.toBeInTheDocument(),
        );
        expect(screen.getByTestId('location')).toHaveAttribute(
            'data-search',
            '?reopenSiteWizard=changeData',
        );
    });

    it('does not reopen the wizard on a failed relaunch, even once stopped: the failed import may have left rows', async () => {
        (relaunchSiteGeneration as jest.Mock).mockImplementation(async () => {
            (getSiteGeneration as jest.Mock).mockResolvedValue({
                generation: buildGeneration({
                    runId: 'run-1',
                    status: 'stopped',
                    phase: 'data',
                }),
            });
            throw new Error('drop failed');
        });
        renderDialog(
            buildGeneration({
                runId: 'run-1',
                status: 'error',
                phase: 'data',
                message: 'import_error_no_line',
            }),
        );
        await userEvent.click(
            await screen.findByText('site_generation_change_data'),
        );
        await waitFor(() => expect(toast).toHaveBeenCalled());
        // let the query tell its new data
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(screen.getByTestId('location')).toHaveAttribute(
            'data-search',
            '',
        );
    });

    it('relaunches and goes back to the data add page on a retry of a data add import', async () => {
        renderDialog(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                settings: undefined,
                status: 'error',
                phase: 'data',
                message: 'import_failed',
            }),
        );
        await userEvent.click(await screen.findByText('site_generation_retry'));
        await waitFor(() =>
            expect(screen.getByTestId('location')).toHaveTextContent(
                '/data/add',
            ),
        );
        expect(relaunchSiteGeneration).toHaveBeenCalled();
        expect(screen.getByTestId('location')).not.toHaveAttribute(
            'data-search',
            '?reopenSiteWizard=retryImport',
        );
    });

    it('counts the lines of the dataset, not the imported ones, for a data add', async () => {
        renderDialog(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                settings: undefined,
                phase: 'launch',
            }),
        );
        expect(
            await screen.findByText(
                /site_generation_dataset_lines|dans le jeu de données/,
            ),
        ).toBeInTheDocument();
        expect(
            screen.queryByText(/site_generation_imported_lines|importées/),
        ).not.toBeInTheDocument();
    });

    it('shows the error and the retry of a data add in error in its launch phase without steps', async () => {
        renderDialog(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                settings: undefined,
                status: 'error',
                phase: 'launch',
                steps: [],
                launch: null,
                message: 'boom',
            }),
        );
        expect(await screen.findByText('boom')).toBeInTheDocument();
        expect(screen.getByText('site_generation_retry')).toBeInTheDocument();
        expect(
            screen.queryByText(/site_generation_launch_intro|Lancement de/),
        ).not.toBeInTheDocument();
    });

    it('warns in the dialog that the AI search of a done data add was turned off', async () => {
        const addData = {
            kind: 'addData' as const,
            modelId: undefined,
            settings: undefined,
            phase: 'launch' as const,
        };
        renderDialog(buildGeneration(addData));
        await screen.findByText('site_generation_step_launch');
        await changeGeneration(
            buildGeneration({
                ...addData,
                status: 'done',
                aiSearchFailure: {
                    precomputedName: 'Recherche IA',
                    message: 'index failed',
                },
            }),
        );
        expect(
            await screen.findByText(/site_generation_ai_search_disabled/),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'error_detail' }),
        ).toBeVisible();
        // the header of a data add, without the success of a new site
        expect(
            screen.getByText('site_generation_data_added_title'),
        ).toBeInTheDocument();
        expect(screen.queryByText('site_generation_done_hint')).toBeNull();
        expect(
            screen.queryByText('site_generation_configured_hint'),
        ).toBeNull();
        expect(screen.queryByTestId('fireworks')).toBeNull();
    });

    it('shows no launch intro when the counts are unknown', async () => {
        renderDialog(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                settings: undefined,
                phase: 'launch',
                launch: { enrichment: counter(0), precomputed: counter(0) },
            }),
        );
        expect(
            await screen.findByText('site_generation_step_launch'),
        ).toBeInTheDocument();
        expect(
            screen.queryByText(/site_generation_launch_intro|Lancement de/),
        ).not.toBeInTheDocument();
    });

    it('counts the imported lines for the wizard', async () => {
        renderDialog(buildGeneration({ phase: 'launch' }));
        expect(
            await screen.findByText(/site_generation_imported_lines|importées/),
        ).toBeInTheDocument();
    });

    it('does not reopen the wizard when the relaunch fails', async () => {
        (relaunchSiteGeneration as jest.Mock).mockRejectedValue(
            new Error('boom'),
        );
        renderDialog(
            buildGeneration({
                status: 'error',
                phase: 'data',
                message: 'import_failed',
            }),
        );
        await userEvent.click(await screen.findByText('site_generation_retry'));
        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith(
                'site_generation_action_error+{"error":"boom"}',
                { type: 'error' },
            ),
        );
        expect(screen.getByTestId('location')).not.toHaveTextContent(
            '/data/existing',
        );
    });

    it('only relaunches on a retry of the model import', async () => {
        renderDialog(
            buildGeneration({ status: 'error', message: 'model_not_found' }),
        );
        expect(await screen.findByText('model_not_found')).toBeInTheDocument();
        await userEvent.click(screen.getByText('site_generation_retry'));
        await waitFor(() => expect(relaunchSiteGeneration).toHaveBeenCalled());
        expect(screen.getByTestId('location')).not.toHaveTextContent(
            '/data/existing',
        );
    });

    it('asks for a confirmation before stopping', async () => {
        renderDialog(buildGeneration());
        await userEvent.click(await screen.findByText('site_generation_stop'));
        expect(
            await screen.findByText('site_generation_stop_title'),
        ).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
        expect(stopSiteGeneration).not.toHaveBeenCalled();
        await userEvent.click(screen.getByText('confirm'));
        await waitFor(() => expect(stopSiteGeneration).toHaveBeenCalled());
    });

    it('shows that the stop is in progress until the API answers', async () => {
        let answer: () => void = () => {};
        (stopSiteGeneration as jest.Mock).mockReturnValue(
            new Promise<void>((resolve) => {
                answer = resolve;
            }),
        );
        renderDialog(buildGeneration());
        await userEvent.click(await screen.findByText('site_generation_stop'));
        expect(screen.queryByText('site_generation_stopping')).toBeNull();
        await userEvent.click(await screen.findByText('confirm'));
        expect(
            await screen.findByText('site_generation_stopping'),
        ).toBeInTheDocument();
        expect(screen.getByText('confirm').closest('button')).toBeDisabled();
        answer();
        await waitFor(() =>
            expect(screen.queryByText('site_generation_stopping')).toBeNull(),
        );
    });

    it('stays open while the generation stops', async () => {
        renderDialog(buildGeneration({ status: 'stopping' }), {
            french: true,
        });
        expect(await screen.findByText(/^Arrêt en cours…/)).toBeInTheDocument();
        expect(
            screen.getByText('Arrêter la génération').closest('button'),
        ).toBeDisabled();
    });

    it('gives the support contact when a step is in error', async () => {
        renderDialog(buildGeneration({ status: 'error', message: 'oops' }));
        await userEvent.click(await screen.findByText('site_generation_stop'));
        expect(await screen.findByRole('link')).toHaveAttribute(
            'href',
            'mailto:support-lodex@listes.istex.fr',
        );
    });

    it('reloads the admin data and tells the site is configured once the generation is done', async () => {
        renderDialog(buildGeneration());
        // the model import changes the name, description and theme
        client.setQueryData(['get-config-tenant'], { theme: 'default' });
        // the wizard writes the memory of the site model
        client.setQueryData(SITE_MODEL_QUERY_KEY, { siteModel: null });
        client.setQueryData([...SITE_MODEL_QUERY_KEY, 'launch'], {
            launch: null,
        });
        await screen.findByText('site_generation_title');
        await changeGeneration(
            buildGeneration({ status: 'done', phase: 'launch' }),
        );
        expect(
            await screen.findByText('site_generation_configured_title'),
        ).toBeInTheDocument();
        expect(screen.queryByText('site_generation_title')).toBeNull();
        // the import succeeded: an invitation to publish later
        expect(
            screen.getByText('site_generation_configured_hint'),
        ).toBeInTheDocument();
        expect(screen.queryByText('site_generation_done_hint')).toBeNull();
        // every step stays on screen, done
        expect(
            screen.getAllByLabelText('site_generation_step_state_done'),
        ).toHaveLength(4);
        // nothing left to stop, and no site to see before its publication,
        // but a celebration all the same
        expect(screen.queryByText('site_generation_stop')).toBeNull();
        expect(screen.queryByText('site_generation_view_site')).toBeNull();
        expect(screen.getByTestId('fireworks')).toBeInTheDocument();
        expect(dispatched).toEqual(expect.arrayContaining(RELOADS));
        expect(client.getQueryData(['get-config-tenant'])).toBeUndefined();
        expect(client.getQueryData(SITE_MODEL_QUERY_KEY)).toBeUndefined();
        expect(
            client.getQueryData([...SITE_MODEL_QUERY_KEY, 'launch']),
        ).toBeUndefined();
        expect(toast).not.toHaveBeenCalled();
    });

    it('closes the configured site popup without a site to see', async () => {
        renderDialog(buildGeneration());
        await screen.findByText('site_generation_title');
        await changeGeneration(
            buildGeneration({ status: 'done', phase: 'launch' }),
        );
        await userEvent.click(await screen.findByText('close'));
        await waitFor(() =>
            expect(
                screen.queryByText('site_generation_configured_title'),
            ).toBeNull(),
        );
        expect(onSuccessClose).toHaveBeenCalled();
    });

    it('closes at once when a data add is done', async () => {
        renderDialog(buildGeneration({ kind: 'addData', modelId: undefined }));
        await screen.findByText('site_generation_title');
        await changeGeneration(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                status: 'done',
                phase: 'launch',
            }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(dispatched).toEqual(expect.arrayContaining(RELOADS));
    });

    it('does not show a generation already done after a data add seen running', async () => {
        renderDialog(buildGeneration({ kind: 'addData', modelId: undefined }));
        await screen.findByText('site_generation_title');
        await changeGeneration(
            buildGeneration({
                kind: 'addData',
                modelId: undefined,
                status: 'done',
                phase: 'launch',
            }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        // a wizard run of which this tab missed every push
        await changeGeneration(
            buildGeneration({ status: 'done', phase: 'launch' }),
        );
        // let the query tell its new data
        await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(
            screen.queryByText('site_generation_configured_title'),
        ).toBeNull();
    });

    it('tells when the theme was not found once the generation is done', async () => {
        renderDialog(buildGeneration());
        await screen.findByText('site_generation_title');
        await changeGeneration(
            buildGeneration({
                status: 'done',
                phase: 'launch',
                themeNotFound: 'nougat',
            }),
        );
        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith(
                'site_wizard_theme_not_found+{"theme":"nougat"}',
                expect.anything(),
            ),
        );
    });

    it('shows a generation pushed by the server without waiting for the poll', async () => {
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
        sessionStorage.setItem('lodex-dbName', 'lodex');
        renderDialog(buildGeneration({ phase: 'model' }));
        expect(
            await screen.findAllByLabelText('site_generation_step_state_done'),
        ).toHaveLength(1);
        // the next poll would answer late: a task blocks the server
        (getSiteGeneration as jest.Mock).mockReturnValue(new Promise(() => {}));
        const handler = mockSocketHandlers.get(
            'lodex_my-tenant-site-generation',
        );
        expect(handler).toBeDefined();

        act(() =>
            handler!({ generation: buildGeneration({ phase: 'launch' }) }),
        );

        await waitFor(() =>
            expect(
                screen.getAllByLabelText('site_generation_step_state_done'),
            ).toHaveLength(3),
        );
    });

    it('shows the dataset being saved on the data step, as the app bar', async () => {
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
        sessionStorage.setItem('lodex-dbName', 'lodex');
        renderDialog(
            buildGeneration({ phase: 'data', importedLines: undefined }),
            { french: true },
        );
        expect(
            await screen.findByText('Import du jeu de données'),
        ).toBeInTheDocument();
        const handler = mockSocketHandlers.get('lodex_my-tenant-progress');
        expect(handler).toBeDefined();

        act(() =>
            handler!({
                type: 'import',
                status: 'SAVING_DATASET',
                progress: 1200,
            }),
        );

        expect(
            await screen.findByText(
                byText('Sauvegarde du jeu de données — 1 200 lignes importées'),
            ),
        ).toBeInTheDocument();
    });

    it('follows the import on the data step until it ends', async () => {
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
        sessionStorage.setItem('lodex-dbName', 'lodex');
        renderDialog(
            buildGeneration({ phase: 'data', importedLines: undefined }),
            { french: true },
        );
        expect(
            await screen.findByText('Import du jeu de données'),
        ).toBeInTheDocument();
        const pushProgress = mockSocketHandlers.get(
            'lodex_my-tenant-progress',
        )!;
        const reconnect = mockSocketHandlers.get('connect')!;
        const saving = byText(
            'Sauvegarde du jeu de données — 1 200 lignes importées',
        );
        const savingProgress = {
            type: 'import',
            status: 'SAVING_DATASET',
            progress: 1200,
        };

        act(() => pushProgress({ type: 'import', status: 'INDEXATION' }));
        expect(await screen.findByText('Indexation...')).toBeInTheDocument();

        act(() => pushProgress({ type: 'import', status: 'PENDING' }));
        await waitFor(() =>
            expect(screen.queryByText('Indexation...')).toBeNull(),
        );

        // a progress missed while disconnected does not stay on screen
        act(() => pushProgress(savingProgress));
        expect(await screen.findByText(saving)).toBeInTheDocument();
        act(() => reconnect(undefined));
        await waitFor(() => expect(screen.queryByText(saving)).toBeNull());
    });

    it('shows the final count once the data step is done', async () => {
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
        sessionStorage.setItem('lodex-dbName', 'lodex');
        renderDialog(buildGeneration({ phase: 'model' }), { french: true });
        expect(
            await screen.findByText(byText('13 483 lignes importées')),
        ).toBeInTheDocument();

        act(() =>
            mockSocketHandlers.get('lodex_my-tenant-progress')!({
                type: 'import',
                status: 'SAVING_DATASET',
                progress: 1200,
            }),
        );

        expect(
            screen.getByText(byText('13 483 lignes importées')),
        ).toBeInTheDocument();
        expect(screen.queryByText(/Sauvegarde du jeu de données/)).toBeNull();
    });

    it('listens to the pushes only once an admin is logged in', async () => {
        const { login, unmount } = renderDialog(null, { isLoggedIn: false });
        expect(mockSocket.on).not.toHaveBeenCalled();
        login();
        await waitFor(() => expect(mockSocket.on).toHaveBeenCalled());
        unmount();
        expect(mockSocket.disconnect).toHaveBeenCalled();
    });

    describe('publication at the end', () => {
        const publishing = (
            status: SiteGenerationView['status'],
            publication: SiteGenerationView['publication'],
        ) =>
            buildGeneration({
                status,
                phase: 'launch',
                launch: {
                    enrichment: counter(7, 7),
                    precomputed: counter(3, 3),
                },
                publication,
            });

        it('shows the publication as a last step', async () => {
            renderDialog(
                buildGeneration({ publication: { state: 'waiting' } }),
            );
            expect(
                await screen.findByText('site_generation_step_publication'),
            ).toBeInTheDocument();
        });

        it('stays open while publishing, the other steps done, and can stop it', async () => {
            renderDialog(publishing('publishing', { state: 'running' }));
            expect(
                await screen.findByText('site_generation_step_publication'),
            ).toBeInTheDocument();
            expect(
                screen.getAllByLabelText('site_generation_step_state_done'),
            ).toHaveLength(4);
            expect(
                getRefetchInterval(
                    {
                        generation: publishing('publishing', {
                            state: 'running',
                        }),
                    },
                    { state: { status: 'success', error: null } },
                ),
            ).toBe(5_000);
            await userEvent.click(screen.getByText('site_generation_stop'));
            expect(
                await screen.findByText(
                    'site_generation_stop_publication_description',
                ),
            ).toBeInTheDocument();
            await userEvent.click(screen.getByText('confirm'));
            await waitFor(() => expect(stopSiteGeneration).toHaveBeenCalled());
        });

        it('shows a failed publication and publishes again on a retry', async () => {
            renderDialog(
                publishing('error', {
                    state: 'error',
                    message: 'site_generation_publication_lost',
                }),
            );
            expect(
                await screen.findByText('site_generation_publication_lost'),
            ).toBeInTheDocument();
            await userEvent.click(screen.getByText('site_generation_retry'));
            await waitFor(() =>
                expect(relaunchSiteGeneration).toHaveBeenCalled(),
            );
        });

        it('does not send to the support when only the publication failed', async () => {
            renderDialog(publishing('error', { state: 'error' }));
            await userEvent.click(
                await screen.findByText('site_generation_stop'),
            );
            expect(
                await screen.findByText(
                    'site_generation_stop_failed_publication_description',
                ),
            ).toBeInTheDocument();
            expect(screen.queryByRole('link')).toBeNull();
        });

        it('reloads the publication and celebrates the site once published', async () => {
            sessionStorage.setItem('lodex-tenant', 'my-tenant');
            renderDialog(publishing('publishing', { state: 'running' }));
            await screen.findByText('site_generation_title');
            await changeGeneration(publishing('done', { state: 'done' }));
            expect(
                await screen.findByText('site_generation_done_title'),
            ).toBeInTheDocument();
            expect(screen.getByTestId('fireworks')).toBeInTheDocument();
            expect(
                screen.getByText('site_generation_done_hint'),
            ).toBeInTheDocument();
            // the admin stays open behind the site
            const link = screen.getByRole('link', {
                name: 'site_generation_view_site',
            });
            expect(link).toHaveAttribute('href', '/instance/my-tenant');
            expect(link).toHaveAttribute('target', '_blank');
            expect(dispatched).toEqual(expect.arrayContaining(RELOADS));
        });

        it('closes the published site popup and tells so', async () => {
            renderDialog(publishing('publishing', { state: 'running' }));
            await screen.findByText('site_generation_title');
            await changeGeneration(publishing('done', { state: 'done' }));
            await userEvent.click(await screen.findByText('close'));
            await waitFor(() =>
                expect(
                    screen.queryByText('site_generation_done_title'),
                ).toBeNull(),
            );
            expect(onSuccessClose).toHaveBeenCalled();
        });

        it('tells the popup closed on a site to see, when it leaves for the site', async () => {
            renderDialog(publishing('publishing', { state: 'running' }));
            await screen.findByText('site_generation_title');
            await changeGeneration(publishing('done', { state: 'done' }));
            await userEvent.click(
                await screen.findByText('site_generation_view_site'),
            );
            await waitFor(() =>
                expect(
                    screen.queryByText('site_generation_done_title'),
                ).toBeNull(),
            );
            expect(onSuccessClose).toHaveBeenCalled();
        });
    });

    it('reloads the admin data once a stopping generation is stopped', async () => {
        renderDialog(buildGeneration({ status: 'stopping' }));
        client.setQueryData(['get-config-tenant'], { theme: 'default' });
        await screen.findByText('site_generation_title');
        await changeGeneration(buildGeneration({ status: 'stopped' }));
        await waitFor(() =>
            expect(screen.queryByText('site_generation_title')).toBeNull(),
        );
        expect(dispatched).toEqual(expect.arrayContaining(RELOADS));
        // a model imported before the stop is kept
        expect(client.getQueryData(['get-config-tenant'])).toBeUndefined();
    });

    describe('the choices of the wizard, kept for a failed data import', () => {
        const choices = {
            modelId: 'a',
            tab: 'text' as const,
            url: '',
            text: 'type:article',
            fileNames: [],
            siteName: '',
            siteDescription: '',
            theme: 'default',
            autoPublish: false,
        };

        beforeEach(() => {
            rememberWizardChoices(choices);
        });

        it('are forgotten once the generation is done', async () => {
            renderDialog(buildGeneration());
            await screen.findByText('site_generation_title');
            await changeGeneration(
                buildGeneration({ status: 'done', phase: 'launch' }),
            );
            await waitFor(() => expect(recallWizardChoices()).toBeNull());
        });

        it('are forgotten once the user stops the generation', async () => {
            renderDialog(buildGeneration());
            await userEvent.click(
                await screen.findByText('site_generation_stop'),
            );
            await userEvent.click(screen.getByText('confirm'));
            await waitFor(() => expect(recallWizardChoices()).toBeNull());
        });

        it('are kept when the data import is relaunched, which stops the generation', async () => {
            renderDialog(
                buildGeneration({
                    status: 'error',
                    phase: 'data',
                    message: 'import_error_no_line',
                }),
            );
            await userEvent.click(
                await screen.findByText('site_generation_change_data'),
            );
            await waitFor(() =>
                expect(relaunchSiteGeneration).toHaveBeenCalled(),
            );
            await changeGeneration(buildGeneration({ status: 'stopped' }));
            expect(recallWizardChoices()).toEqual(choices);
        });
    });

    it('does not close with Escape', async () => {
        renderDialog(buildGeneration());
        await screen.findByText('site_generation_title');
        await userEvent.keyboard('{Escape}');
        expect(screen.getByText('site_generation_title')).toBeInTheDocument();
    });

    it('shows a toast when stopping fails and closes the confirmation', async () => {
        (stopSiteGeneration as jest.Mock).mockRejectedValue(new Error('boom'));
        renderDialog(buildGeneration());
        await userEvent.click(await screen.findByText('site_generation_stop'));
        await userEvent.click(await screen.findByText('confirm'));
        await waitFor(() => expect(toast).toHaveBeenCalled());
        await waitFor(() =>
            expect(screen.queryByText('site_generation_stop_title')).toBeNull(),
        );
    });

    it('waits for an admin login before fetching the generation', async () => {
        const { login } = renderDialog(buildGeneration(), {
            isLoggedIn: false,
        });
        // let a fetch that would wrongly start settle
        await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
        expect(getSiteGeneration).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog')).toBeNull();

        login();
        expect(
            await screen.findByText('site_generation_title'),
        ).toBeInTheDocument();
        expect(getSiteGeneration).toHaveBeenCalled();
    });

    it.each([401, 403])(
        'hides the progress when the session is refused (%s)',
        async (code) => {
            renderDialog(buildGeneration());
            await screen.findByText('site_generation_title');
            (getSiteGeneration as jest.Mock).mockRejectedValue(
                Object.assign(new Error('unauthorized'), { code }),
            );
            await client.invalidateQueries({
                queryKey: SITE_GENERATION_QUERY_KEY,
            });
            await waitFor(() =>
                expect(screen.queryByText('site_generation_title')).toBeNull(),
            );
        },
    );

    it.each([401, 403])(
        'stops polling once the session is refused (%s)',
        (code) => {
            const running = { generation: buildGeneration() };
            expect(
                getRefetchInterval(running, {
                    state: {
                        status: 'error',
                        error: Object.assign(new Error('unauthorized'), {
                            code,
                        }),
                    },
                }),
            ).toBe(false);
            expect(
                getRefetchInterval(running, {
                    state: {
                        status: 'error',
                        error: Object.assign(new Error('down'), { code: 502 }),
                    },
                }),
            ).toBe(5000);
        },
    );

    it.each([
        ['running', 5000],
        ['error', 5000],
        ['stopping', 5000],
        ['done', false],
        ['stopped', false],
    ] as const)('polls a %s generation: %s', (status, interval) => {
        expect(
            getRefetchInterval(
                { generation: buildGeneration({ status }) },
                { state: { status: 'success', error: null } },
            ),
        ).toBe(interval);
    });

    it('keeps the progress after another failed fetch', async () => {
        renderDialog(buildGeneration());
        await screen.findByText('site_generation_title');
        (getSiteGeneration as jest.Mock).mockRejectedValue(
            Object.assign(new Error('down'), { code: 502 }),
        );
        await client.invalidateQueries({ queryKey: SITE_GENERATION_QUERY_KEY });
        await waitFor(() =>
            expect(
                client.getQueryState([...SITE_GENERATION_QUERY_KEY, true])
                    ?.status,
            ).toBe('error'),
        );
        expect(screen.getByText('site_generation_title')).toBeInTheDocument();
    });

    it('translates the error of a refused action', async () => {
        (relaunchSiteGeneration as jest.Mock).mockRejectedValue(
            new Error('no_site_generation'),
        );
        renderDialog(buildGeneration({ status: 'error', message: 'oops' }), {
            translate: (label, options) =>
                options
                    ? `${label}+${JSON.stringify(options)}`
                    : `translated:${label}`,
        });
        await userEvent.click(
            await screen.findByText('translated:site_generation_retry'),
        );
        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith(
                'site_generation_action_error+{"error":"translated:no_site_generation"}',
                { type: 'error' },
            ),
        );
    });
});

describe('SiteGenerationSteps', () => {
    it('shows the progress of the upload on the data step', () => {
        render(
            <French>
                <SiteGenerationSteps
                    steps={[
                        { key: 'data', state: 'running' },
                        { key: 'model', state: 'waiting' },
                    ]}
                    view={buildGeneration({
                        phase: 'data',
                        importedLines: undefined,
                    })}
                    uploadProgress={45}
                />
            </French>,
        );
        expect(
            screen.getByText(byText('Envoi des données : 45 %')),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Import du modèle hal2lodex'),
        ).toBeInTheDocument();
    });

    it('shows the progress of the running enrichment in the launch block', () => {
        render(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'launch', state: 'running' }]}
                    view={buildGeneration({
                        phase: 'launch',
                        steps: [
                            {
                                name: 'enrichment1',
                                type: 'enrichment',
                                position: 1,
                                state: 'running',
                            },
                            ...waitingSteps('precomputed', 1),
                        ],
                    })}
                    jobProgress={{
                        type: 'enricher',
                        status: 'ENRICHING',
                        progress: 1200,
                        target: 5000,
                    }}
                />
            </French>,
        );
        const bars = screen.getAllByRole('progressbar');
        expect(bars).toHaveLength(1);
        expect(bars[0]).toHaveAttribute('aria-valuenow', '24');
        expect(screen.getByText(byText('1 200 / 5 000'))).toBeInTheDocument();
    });

    it('shows the progress of the running enrichment once, when two enrichment groups have a running step', () => {
        render(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'launch', state: 'running' }]}
                    view={buildGeneration({
                        phase: 'launch',
                        steps: [
                            {
                                name: 'enrichment1',
                                type: 'enrichment',
                                position: 1,
                                state: 'running',
                            },
                            {
                                name: 'precomputed1',
                                type: 'precomputed',
                                position: 2,
                                state: 'waiting',
                            },
                            {
                                name: 'enrichment2',
                                type: 'enrichment',
                                position: 3,
                                state: 'running',
                            },
                        ],
                    })}
                    jobProgress={{
                        type: 'enricher',
                        status: 'ENRICHING',
                        progress: 1200,
                        target: 5000,
                    }}
                />
            </French>,
        );
        expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    });

    it('shows the progress of a precomputation in percent, and none for another type', () => {
        const { rerender } = render(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'launch', state: 'running' }]}
                    view={buildGeneration({
                        phase: 'launch',
                        steps: [
                            {
                                name: 'precomputed1',
                                type: 'precomputed',
                                position: 1,
                                state: 'running',
                            },
                        ],
                    })}
                    jobProgress={{
                        type: 'precomputer',
                        status: 'PRECOMPUTING',
                        progress: 55,
                        target: 100,
                    }}
                />
            </French>,
        );
        expect(screen.getByText('55 %')).toBeInTheDocument();
        rerender(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'launch', state: 'running' }]}
                    view={buildGeneration({
                        phase: 'launch',
                        steps: [
                            {
                                name: 'precomputed1',
                                type: 'precomputed',
                                position: 1,
                                state: 'running',
                            },
                        ],
                    })}
                    jobProgress={{
                        type: 'import',
                        status: 'IMPORT_RUNNING',
                        progress: 12,
                    }}
                />
            </French>,
        );
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('shows no count beside the bar when the job has nothing to do', () => {
        render(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'publication', state: 'running' }]}
                    view={buildGeneration({
                        status: 'publishing',
                        publication: { state: 'running' },
                    })}
                    jobProgress={{
                        type: 'publisher',
                        status: 'PUBLISH_DOCUMENT',
                        progress: 0,
                        target: 0,
                    }}
                />
            </French>,
        );
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByText('0')).not.toBeInTheDocument();
    });

    it('shows the progress of the publication in its block', () => {
        render(
            <French>
                <SiteGenerationSteps
                    steps={[{ key: 'publication', state: 'running' }]}
                    view={buildGeneration({
                        status: 'publishing',
                        publication: { state: 'running' },
                    })}
                    jobProgress={{
                        type: 'publisher',
                        status: 'PUBLISH_DOCUMENT',
                        progress: 10,
                        target: 40,
                    }}
                />
            </French>,
        );
        expect(screen.getByRole('progressbar')).toHaveAttribute(
            'aria-valuenow',
            '25',
        );
        expect(screen.getByText(byText('10 / 40'))).toBeInTheDocument();
    });
});
