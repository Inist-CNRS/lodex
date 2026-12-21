import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { within } from '@testing-library/dom';
import { AI_SEARCH_MENU_ROLE, toast } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { getConfigTenant, updateConfigTenant } from '../api/configTenant';
import { AiSearchConfigPage } from './AiSearchConfigPage';

jest.mock('../api/configTenant', () => ({
    getConfigTenant: jest.fn(),
    updateConfigTenant: jest.fn(),
}));
jest.mock('@lodex/frontend-common/fetch/fetch', () => ({
    __esModule: true,
    default: jest.fn(),
}));
jest.mock('@lodex/frontend-common/getUserSessionStorageInfo', () => ({
    getUserSessionStorageInfo: () => ({ token: 'token' }),
}));
jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

const menuItem = (role: string, position = 'left') => ({
    label: { en: role, fr: role },
    icon: 'faX',
    position,
    role,
});

const stored = (aiSearch: unknown, menu: unknown[]) => ({
    _id: 'id',
    front: { menu },
    ...(aiSearch ? { aiSearch } : {}),
});

const setup = (
    config: unknown,
    precomputedList: Promise<unknown> = Promise.resolve({
        response: [
            { name: 'vector', webServiceUrl: 'ezs:/precomputed/vectors' },
            {
                name: 'other',
                webServiceUrl: 'https://data-computer.services.istex.fr/v1/lda',
            },
        ],
    }),
) => {
    (getConfigTenant as jest.Mock).mockResolvedValue({ response: config });
    (updateConfigTenant as jest.Mock).mockImplementation(async (c) => ({
        response: c,
    }));
    (fetch as jest.Mock).mockReturnValue(precomputedList);
    // a failed save is expected in some tests: keep the output readable
    const queryClient = new QueryClient({
        logger: { log: () => {}, warn: console.warn, error: () => {} },
    });
    return render(
        <MemoryRouter>
            <QueryClientProvider client={queryClient}>
                <TestI18N>
                    <AiSearchConfigPage />
                </TestI18N>
            </QueryClientProvider>
        </MemoryRouter>,
    );
};

const aiSearchItems = (call: number = 0) =>
    (updateConfigTenant as jest.Mock).mock.calls[call][0].front.menu.filter(
        (item: { role: string }) => item.role === AI_SEARCH_MENU_ROLE,
    );

const saveButton = () => screen.getByRole('button', { name: 'save' });
// the save button only shows once something changed
const expectNothingToSave = () =>
    expect(screen.queryByRole('button', { name: 'save' })).toBeNull();
// the settings are disabled until the config and the precomputeds are loaded
const waitForLoaded = () =>
    waitFor(() => expect(screen.getByRole('checkbox')).toBeEnabled());

// the settings are only saved by the button
const save = async () => {
    await waitFor(() => expect(saveButton()).toBeEnabled());
    fireEvent.click(saveButton());
    await waitFor(() => expect(updateConfigTenant).toHaveBeenCalled());
};

describe('AiSearchConfigPage', () => {
    beforeEach(() => jest.clearAllMocks());

    it('saves nothing before the button is clicked', async () => {
        setup(stored(null, []));
        await waitForLoaded();
        expectNothingToSave();
        fireEvent.click(await screen.findByRole('checkbox'));

        expect(await screen.findByRole('combobox')).toBeTruthy();
        expect(saveButton()).toBeEnabled();
        expect(updateConfigTenant).not.toHaveBeenCalled();
    });

    it('disables the button again once the change is undone', async () => {
        setup(stored(null, []));
        const toggle = await screen.findByRole('checkbox');
        await waitFor(() => expect(toggle).toBeEnabled());
        fireEvent.click(toggle);
        fireEvent.click(toggle);

        expectNothingToSave();
    });

    it('shows the switch off and no precomputed select when disabled', async () => {
        setup(stored(null, []));
        const toggle = await screen.findByRole('checkbox');
        await waitFor(() => expect(getConfigTenant).toHaveBeenCalled());
        expect(toggle).not.toBeChecked();
        expect(screen.queryByRole('combobox')).toBeNull();
    });

    it('shows the precomputed select once the switch is on', async () => {
        setup(stored(null, []));
        fireEvent.click(await screen.findByRole('checkbox'));
        expect(await screen.findByRole('combobox')).toBeTruthy();
    });

    it('saves the switch and the chosen precomputed', async () => {
        setup(stored({ enabled: true, precomputedName: null }, []));
        fireEvent.mouseDown(await screen.findByRole('combobox'));
        fireEvent.click(
            await within(await screen.findByRole('listbox')).findByText(
                'vector',
            ),
        );
        await save();
        expect(
            (updateConfigTenant as jest.Mock).mock.calls[0][0].aiSearch,
        ).toEqual({ enabled: true, precomputedName: 'vector' });
    });

    it('only offers the precomputeds of the vectors script', async () => {
        setup(stored({ enabled: true, precomputedName: null }, []));
        fireEvent.mouseDown(await screen.findByRole('combobox'));
        const listbox = await screen.findByRole('listbox');
        expect(within(listbox).getByText('vector')).toBeTruthy();
        expect(within(listbox).queryByText('other')).toBeNull();
    });

    it('greys out the precomputed select when no vectors precomputed exists', async () => {
        setup(
            stored({ enabled: true, precomputedName: null }, []),
            Promise.resolve({
                response: [
                    {
                        name: 'other',
                        webServiceUrl:
                            'https://data-computer.services.istex.fr/v1/lda',
                    },
                ],
            }),
        );
        expect(
            await screen.findByText('ai_search_no_precomputed'),
        ).toBeTruthy();
        expect(screen.getByRole('combobox')).toHaveAttribute(
            'aria-disabled',
            'true',
        );
    });

    it('adds the menu item the first time the AI search is enabled', async () => {
        setup(stored(null, [menuItem('home'), menuItem('admin', 'advanced')]));
        fireEvent.click(await screen.findByRole('checkbox'));
        await save();
        const menu = (updateConfigTenant as jest.Mock).mock.calls[0][0].front
            .menu;
        expect(aiSearchItems()).toHaveLength(1);
        expect(menu.map((i: { role: string }) => i.role)).toEqual([
            'home',
            AI_SEARCH_MENU_ROLE,
            'admin',
        ]);
    });

    it('does not add the menu item twice', async () => {
        setup(stored(null, [menuItem(AI_SEARCH_MENU_ROLE)]));
        fireEvent.click(await screen.findByRole('checkbox'));
        await save();
        expect(aiSearchItems()).toHaveLength(1);
    });

    it('does not add the menu item back when it was removed and the AI search was already enabled', async () => {
        setup(stored({ enabled: true, precomputedName: null }, []));
        fireEvent.mouseDown(await screen.findByRole('combobox'));
        fireEvent.click(
            await within(await screen.findByRole('listbox')).findByText(
                'vector',
            ),
        );
        await save();
        expect(aiSearchItems()).toHaveLength(0);
    });

    it('keeps the other settings of the stored config', async () => {
        setup({
            ...stored(null, [menuItem('home')]),
            enableAutoPublication: true,
            front: { menu: [menuItem('home')], theme: 'default' },
        });
        fireEvent.click(await screen.findByRole('checkbox'));
        await save();
        expect((updateConfigTenant as jest.Mock).mock.calls[0][0]).toEqual(
            expect.objectContaining({
                _id: 'id',
                enableAutoPublication: true,
                front: expect.objectContaining({ theme: 'default' }),
                aiSearch: { enabled: true, precomputedName: null },
            }),
        );
    });

    it('disables the switch while the precomputed list is loading', async () => {
        setup(
            stored({ enabled: true, precomputedName: null }, []),
            new Promise(() => {}),
        );
        // the select shows once the config is loaded; the list never is
        const select = await screen.findByRole('combobox');
        expect(screen.getByRole('checkbox')).toBeChecked();
        expect(screen.getByRole('checkbox')).toBeDisabled();
        expect(select).toHaveAttribute('aria-disabled', 'true');
    });

    describe('scope texts', () => {
        const withTexts = (enabled = true) =>
            stored(
                {
                    enabled,
                    precomputedName: 'vector',
                    description: { fr: 'Ancien', en: '' },
                },
                [],
            );

        it('shows the stored scope texts', async () => {
            setup(withTexts());
            expect(
                await screen.findByLabelText('ai_search_description_fr'),
            ).toHaveValue('Ancien');
            expect(
                screen.getByLabelText('ai_search_description_en'),
            ).toHaveValue('');
        });

        it('explains the scope texts in a help icon, not under the fields', async () => {
            setup(withTexts());
            await screen.findByLabelText('ai_search_description_fr');

            expect(
                screen.getAllByTitle('ai_search_description_helper'),
            ).toHaveLength(2);
            expect(
                screen.queryByText('ai_search_description_helper'),
            ).toBeNull();
        });

        it('saves the scope texts without dropping the other settings', async () => {
            setup(withTexts());
            const field = await screen.findByLabelText(
                'ai_search_description_fr',
            );
            await waitForLoaded();
            expectNothingToSave();
            fireEvent.change(field, { target: { value: 'Ancien nouveau' } });
            await save();
            expect(
                (updateConfigTenant as jest.Mock).mock.calls[0][0].aiSearch,
            ).toEqual({
                enabled: true,
                precomputedName: 'vector',
                description: { fr: 'Ancien nouveau', en: '' },
            });
        });

        it('keeps the scope texts when the switch is turned', async () => {
            setup(withTexts());
            await screen.findByLabelText('ai_search_description_fr');
            const toggle = screen.getByRole('checkbox');
            await waitFor(() => expect(toggle).toBeEnabled());
            fireEvent.click(toggle);
            await save();
            expect(
                (updateConfigTenant as jest.Mock).mock.calls[0][0].aiSearch,
            ).toEqual({
                enabled: false,
                precomputedName: 'vector',
                description: { fr: 'Ancien', en: '' },
            });
        });

        it('shows the texts stored meanwhile once the config is read again', async () => {
            setup(
                stored(
                    {
                        enabled: true,
                        precomputedName: null,
                        description: { fr: 'Ancien', en: '' },
                    },
                    [],
                ),
            );
            await screen.findByLabelText('ai_search_description_fr');
            // another admin changed the texts: the next read returns them
            (getConfigTenant as jest.Mock).mockResolvedValue({
                response: stored(
                    {
                        enabled: true,
                        precomputedName: null,
                        description: { fr: 'Autre', en: '' },
                    },
                    [],
                ),
            });
            fireEvent.mouseDown(await screen.findByRole('combobox'));
            fireEvent.click(
                await within(await screen.findByRole('listbox')).findByText(
                    'vector',
                ),
            );
            await save();

            await waitFor(() =>
                expect(
                    screen.getByLabelText('ai_search_description_fr'),
                ).toHaveValue('Autre'),
            );
            expectNothingToSave();
        });

        it('keeps the other language saved meanwhile by another admin', async () => {
            setup(withTexts());
            const field = await screen.findByLabelText(
                'ai_search_description_fr',
            );
            await waitForLoaded();
            expectNothingToSave();
            // another admin saved the English text after the page was loaded
            (getConfigTenant as jest.Mock).mockResolvedValue({
                response: stored(
                    {
                        enabled: true,
                        precomputedName: 'vector',
                        description: { fr: 'Ancien', en: 'Scope B' },
                    },
                    [],
                ),
            });
            fireEvent.change(field, { target: { value: 'Nouveau' } });
            await save();
            expect(
                (updateConfigTenant as jest.Mock).mock.calls[0][0].aiSearch
                    .description,
            ).toEqual({ fr: 'Nouveau', en: 'Scope B' });
        });

        it('does not save a setting put back to its stored value', async () => {
            setup(
                withTexts(),
                Promise.resolve({
                    response: [
                        {
                            name: 'vector',
                            webServiceUrl: 'ezs:/precomputed/vectors',
                        },
                        {
                            name: 'vector2',
                            webServiceUrl: 'ezs:/precomputed/vectors',
                        },
                    ],
                }),
            );
            const field = await screen.findByLabelText(
                'ai_search_description_fr',
            );
            await waitForLoaded();
            expectNothingToSave();
            const pick = async (name: string) => {
                fireEvent.mouseDown(screen.getByRole('combobox'));
                fireEvent.click(
                    await within(await screen.findByRole('listbox')).findByText(
                        name,
                    ),
                );
            };
            await pick('vector2');
            await pick('vector');
            fireEvent.change(field, { target: { value: 'Nouveau' } });
            // another admin chose another precomputed after the page was loaded
            (getConfigTenant as jest.Mock).mockResolvedValue({
                response: stored(
                    {
                        enabled: true,
                        precomputedName: 'vector2',
                        description: { fr: 'Ancien', en: '' },
                    },
                    [],
                ),
            });
            await save();
            expect(
                (updateConfigTenant as jest.Mock).mock.calls[0][0].aiSearch,
            ).toEqual({
                enabled: true,
                precomputedName: 'vector2',
                description: { fr: 'Nouveau', en: '' },
            });
        });

        it('hides the scope texts when the AI search is off', async () => {
            setup(withTexts(false));
            await screen.findByRole('checkbox');
            await waitFor(() => expect(getConfigTenant).toHaveBeenCalled());
            expect(
                screen.queryByLabelText('ai_search_description_fr'),
            ).toBeNull();
        });
    });

    it('reports a failed save with its own message', async () => {
        setup(stored(null, []));
        (updateConfigTenant as jest.Mock).mockResolvedValue({
            error: new Error('boom'),
        });
        fireEvent.click(await screen.findByRole('checkbox'));
        fireEvent.click(saveButton());
        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith('ai_search_save_error', {
                type: 'error',
            }),
        );
    });
});
