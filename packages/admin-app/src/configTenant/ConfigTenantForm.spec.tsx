import { ConfigTenantFormView } from './ConfigTenantForm';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { render, userEvent } from '../test-utils';

import configTenant from '../../../../configTenant.json';
import { fireEvent, waitFor, within } from '@testing-library/dom';

// the site title and description section saves through the fields API
jest.mock('../api/field', () => ({
    patchOverview: jest.fn(),
}));

// @ts-expect-error TS7006
function TestConfigTenantFormView(props) {
    return (
        <TestI18N>
            <ConfigTenantFormView {...props} />
        </TestI18N>
    );
}

const availableThemes = [
    {
        value: 'default',
        name: {
            fr: 'Système',
            en: 'System',
        },
        description: {
            fr: 'Thème système',
            en: 'System theme',
        },
        defaultVariables: {},
    },
    {
        value: 'nougat',
        name: {
            fr: 'Nougat',
            en: 'Nougat',
        },
        description: {
            fr: 'Thème système qui ressemble au Nougat',
            en: 'System theme that looks like Nougat',
        },
        defaultVariables: {
            for: 'nougat',
        },
    },
];

describe('ConfigTenantForm', () => {
    it('should render a form allowing to update config', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        expect(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        ).toBeChecked();

        expect(screen.getByLabelText('user')).toBeInTheDocument();
        expect(screen.getByLabelText('user')).toBeChecked();

        expect(
            screen.getAllByLabelText('Username', {}).at(0)!,
        ).toBeInTheDocument();
        expect(screen.getAllByLabelText('Username').at(0)).toHaveValue('user');

        expect(
            screen.getAllByLabelText('Password', {}).at(0)!,
        ).toBeInTheDocument();
        expect(screen.getAllByLabelText('Password').at(0)).toHaveValue(
            'secret',
        );

        expect(screen.getByLabelText('contributor')).toBeInTheDocument();
        expect(screen.getByLabelText('contributor')).not.toBeChecked();

        expect(screen.getByLabelText('notification_email')).toBeInTheDocument();
        expect(screen.getByLabelText('notification_email')).toHaveValue('');

        expect(
            screen.getAllByLabelText('Username', {}).at(1),
        ).toBeInTheDocument();
        expect(screen.getAllByLabelText('Username').at(1)).toHaveValue(
            'contributor',
        );

        expect(
            screen.getAllByLabelText('Password', {}).at(1),
        ).toBeInTheDocument();
        expect(screen.getAllByLabelText('Password').at(1)).toHaveValue(
            'secret',
        );

        expect(screen.getByRole('radio', { name: /^System/ })).toBeChecked();

        expect(
            screen.getByLabelText('enrichment_batch_size'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('enrichment_batch_size')).toHaveValue(10);

        // Cannot test AceEditor presence nor its value

        // nothing to save yet
        expect(screen.queryByText('save')).not.toBeInTheDocument();
        expect(screen.getByText('no_changes')).toBeInTheDocument();

        // the dock offers to save once something changed
        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...configTenant,
            enableAutoPublication: !configTenant.enableAutoPublication,
        });
    });
    it('cancel restores the saved values', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );
        const autoPublication = screen.getByRole('checkbox', {
            name: 'enableAutoPublication',
        });
        const initiallyChecked = (autoPublication as HTMLInputElement).checked;

        await userEvent.click(autoPublication);
        await userEvent.click(screen.getByText('cancel'));

        expect(
            (
                screen.getByRole('checkbox', {
                    name: 'enableAutoPublication',
                }) as HTMLInputElement
            ).checked,
        ).toBe(initiallyChecked);
        expect(screen.getByText('no_changes')).toBeInTheDocument();
        expect(handleSave).not.toHaveBeenCalled();
    });

    it('cannot cancel while saving', async () => {
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={jest.fn()}
                isSubmitting
            />,
        );

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );

        expect(screen.getByRole('button', { name: 'cancel' })).toBeDisabled();
    });

    it('shows no change once the changes are saved', async () => {
        const handleSave = jest.fn().mockResolvedValue(undefined);
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        await userEvent.click(screen.getByText('save'));

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(await screen.findByText('no_changes')).toBeInTheDocument();
    });

    it('keeps the changes when the save fails', async () => {
        const handleSave = jest.fn().mockRejectedValue(new Error('down'));
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        await userEvent.click(screen.getByText('save'));

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(screen.getByText('save')).toBeInTheDocument();
    });
    it('should offer to save again only after a new change', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleCancel={() => {}}
                handleSave={handleSave}
            />,
        );

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        expect(screen.getByRole('button', { name: 'save' })).toBeEnabled();

        await userEvent.click(screen.getByRole('button', { name: 'save' }));

        expect(handleSave).toHaveBeenCalledTimes(1);
        await waitFor(() => {
            expect(
                screen.queryByRole('button', { name: 'save' }),
            ).not.toBeInTheDocument();
        });

        // the page then receives the saved config
        screen.rerender(
            <TestConfigTenantFormView
                initialConfig={handleSave.mock.calls[0][0]}
                availableThemes={availableThemes}
                handleCancel={() => {}}
                handleSave={handleSave}
            />,
        );
        expect(
            screen.queryByRole('button', { name: 'save' }),
        ).not.toBeInTheDocument();
        expect(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        ).not.toBeChecked();
    });
    it('should keep save enabled when saving fails', async () => {
        const handleSave = jest.fn().mockRejectedValue(new Error('boom'));
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleCancel={() => {}}
                handleSave={handleSave}
            />,
        );

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        await userEvent.click(screen.getByRole('button', { name: 'save' }));

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'save' })).toBeEnabled();
    });
    it('should save a config created before the antispam filter and the theme existed', async () => {
        const handleSave = jest.fn();
        const {
            antispamFilter: _antispamFilter,
            theme: _theme,
            ...oldConfigTenant
        } = configTenant;
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={oldConfigTenant}
                availableThemes={availableThemes}
                handleCancel={() => {}}
                handleSave={handleSave}
            />,
        );

        expect(screen.getByRole('radio', { name: /^System/ })).toBeChecked();
        expect(
            screen.getByRole('checkbox', { name: 'antispam_filter' }),
        ).not.toBeChecked();

        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        await userEvent.click(screen.getByRole('button', { name: 'save' }));

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...oldConfigTenant,
            enableAutoPublication: false,
            theme: 'default',
            antispamFilter: {
                active: false,
                recaptchaClientKey: null,
                recaptchaSecretKey: null,
            },
        });
    });
    it('should update front theme when changing theme', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        expect(screen.getByRole('radio', { name: /^System/ })).toBeChecked();

        await userEvent.click(screen.getByRole('radio', { name: /^Nougat/ }));
        expect(screen.getByRole('radio', { name: /^Nougat/ })).toBeChecked();

        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...configTenant,
            theme: 'nougat',
            front: {
                ...configTenant.front,
                theme: { for: 'nougat' },
            },
        });
    });

    describe('recommended theme', () => {
        const renderWithRecommendedTheme = (recommendedTheme?: string) =>
            render(
                <TestConfigTenantFormView
                    initialConfig={configTenant}
                    availableThemes={availableThemes}
                    recommendedTheme={recommendedTheme}
                    handleSave={() => {}}
                />,
            );
        const themeCard = (screen: ReturnType<typeof render>, name: RegExp) =>
            screen.getByRole('radio', { name }).closest('label')!;

        it('lists the themes as radio buttons in a group', () => {
            const screen = renderWithRecommendedTheme();
            const group = screen.getByRole('radiogroup', { name: 'theme' });
            expect(within(group).getAllByRole('radio')).toHaveLength(2);
        });

        it('tags the recommended theme', () => {
            const screen = renderWithRecommendedTheme('nougat');
            expect(themeCard(screen, /^Nougat/)).toHaveTextContent(
                'site_wizard_theme_recommended',
            );
            expect(themeCard(screen, /^System/)).not.toHaveTextContent(
                'site_wizard_theme_recommended',
            );
        });

        it('tags no theme without recommendation', () => {
            const screen = renderWithRecommendedTheme();
            expect(
                screen.queryByText('site_wizard_theme_recommended'),
            ).not.toBeInTheDocument();
        });
    });

    it.each([
        ['instance_is_private only_contributor_can_annotate', true, true],
        ['instance_is_public only_contributor_can_annotate', false, true],
        ['instance_is_private everyone_can_contribute', true, false],
        ['instance_is_public everyone_can_contribute', false, false],
    ])(
        'should display "%s" when userAuth.active is %s and contributorAuth.active is %s',
        async (message, userAuthActive, contributorAuthActive) => {
            const handleSave = jest.fn();
            const screen = render(
                <TestConfigTenantFormView
                    initialConfig={{
                        ...configTenant,
                        userAuth: {
                            active: userAuthActive,
                            username: null,
                            password: null,
                        },
                        contributorAuth: {
                            active: contributorAuthActive,
                            username: null,
                            password: null,
                        },
                    }}
                    availableThemes={availableThemes}
                    handleSave={handleSave}
                />,
            );
            expect(screen.getByText(message)).toBeInTheDocument();
        },
    );

    it('should reject invalid notification email', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        await waitFor(() => {
            fireEvent.change(
                screen.getAllByLabelText('notification_email').at(0)!,
                {
                    target: { value: 'invalidEmail' },
                },
            );
        });
        expect(
            screen.getAllByLabelText('notification_email').at(0)!,
        ).toHaveValue('invalidEmail');
        expect(screen.getByText('error_invalid_email')).toBeInTheDocument();

        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(0);
    });

    it('should accept no notification email', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={{
                    ...configTenant,
                    notificationEmail: 'admin@inist.fr',
                }}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        await waitFor(() => {
            fireEvent.change(
                screen.getAllByLabelText('notification_email').at(0)!,
                {
                    target: { value: '' },
                },
            );
        });
        expect(
            screen.getAllByLabelText('notification_email').at(0)!,
        ).toHaveValue('');
        expect(
            screen.queryByText('error_invalid_email'),
        ).not.toBeInTheDocument();

        expect(screen.queryByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...configTenant,
            notificationEmail: null,
        });
    });

    it('should reject null recaptchaClientKey and null recaptchaSecretKey when antispamFilter.active is true', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={{
                    ...configTenant,
                    antispamFilter: {
                        active: true,
                        recaptchaClientKey: null,
                        recaptchaSecretKey: null,
                    },
                }}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        expect(
            screen.getByRole('checkbox', { name: 'antispam_filter' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('checkbox', { name: 'antispam_filter' }),
        ).toBeChecked();

        expect(
            screen.getByLabelText('recaptcha_client_key'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('recaptcha_client_key')).toHaveValue('');

        expect(
            screen.getByLabelText('recaptcha_secret_key'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('recaptcha_secret_key')).toHaveValue('');

        // the dock offers to save once something changed
        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(0);
    });

    it('should accept null recaptchaClientKey and null recaptchaSecretKey when antispamFilter.active is false', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={{
                    ...configTenant,
                    antispamFilter: {
                        active: false,
                        recaptchaClientKey: null,
                        recaptchaSecretKey: null,
                    },
                }}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        expect(
            screen.getByRole('checkbox', { name: 'antispam_filter' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('checkbox', { name: 'antispam_filter' }),
        ).not.toBeChecked();

        expect(
            screen.getByLabelText('recaptcha_client_key'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('recaptcha_client_key')).toHaveValue('');

        expect(
            screen.getByLabelText('recaptcha_secret_key'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('recaptcha_secret_key')).toHaveValue('');

        // the dock offers to save once something changed
        await userEvent.click(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        );
        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...configTenant,
            enableAutoPublication: !configTenant.enableAutoPublication,
            antispamFilter: {
                active: false,
                recaptchaClientKey: null,
                recaptchaSecretKey: null,
            },
        });
    });
    it('should allow to update everything', async () => {
        const handleSave = jest.fn();
        const screen = render(
            <TestConfigTenantFormView
                initialConfig={configTenant}
                availableThemes={availableThemes}
                handleSave={handleSave}
            />,
        );

        expect(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        ).toBeInTheDocument();
        await waitFor(() => {
            fireEvent.click(
                screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
            );
        });
        expect(
            screen.getByRole('checkbox', { name: 'enableAutoPublication' }),
        ).not.toBeChecked();

        await waitFor(() => {
            fireEvent.click(screen.getByLabelText('user'));
        });
        expect(screen.getByLabelText('user')).not.toBeChecked();

        await waitFor(() => {
            fireEvent.change(screen.getAllByLabelText('Username').at(0)!, {
                target: { value: 'newUser' },
            });
        });
        expect(screen.getAllByLabelText('Username').at(0)).toHaveValue(
            'newUser',
        );

        await waitFor(() => {
            fireEvent.change(screen.getAllByLabelText('Password').at(0)!, {
                target: { value: 'userSecret' },
            });
        });
        expect(screen.getAllByLabelText('Password').at(0)).toHaveValue(
            'userSecret',
        );

        await waitFor(() => {
            fireEvent.click(screen.getByLabelText('contributor'));
        });
        expect(screen.getByLabelText('contributor')).toBeChecked();

        await waitFor(() => {
            fireEvent.change(screen.getAllByLabelText('Username').at(1)!, {
                target: { value: 'newContributor' },
            });
        });
        expect(screen.getAllByLabelText('Username').at(1)).toHaveValue(
            'newContributor',
        );

        await waitFor(() => {
            fireEvent.change(screen.getAllByLabelText('Password').at(1)!, {
                target: { value: 'contributorSecret' },
            });
        });
        expect(screen.getAllByLabelText('Password').at(1)).toHaveValue(
            'contributorSecret',
        );

        await waitFor(() => {
            fireEvent.change(
                screen.getAllByLabelText('notification_email').at(0)!,
                {
                    target: { value: 'admin@inist.fr' },
                },
            );
        });
        expect(
            screen.getAllByLabelText('notification_email').at(0)!,
        ).toHaveValue('admin@inist.fr');

        await userEvent.click(screen.getByRole('radio', { name: /^Nougat/ }));
        expect(screen.getByRole('radio', { name: /^Nougat/ })).toBeChecked();
        await waitFor(() => {
            fireEvent.change(screen.getByLabelText('enrichment_batch_size'), {
                target: { value: '20' },
            });
        });
        expect(screen.getByLabelText('enrichment_batch_size')).toHaveValue(20);

        // Cannot test AceEditor presence nor its value

        expect(screen.getByText('save')).toBeInTheDocument();

        await waitFor(() => {
            fireEvent.click(screen.getByText('save'));
        });

        expect(handleSave).toHaveBeenCalledTimes(1);
        expect(handleSave).toHaveBeenCalledWith({
            ...configTenant,
            enableAutoPublication: false,
            userAuth: {
                active: false,
                username: 'newUser',
                password: 'userSecret',
            },
            contributorAuth: {
                active: true,
                username: 'newContributor',
                password: 'contributorSecret',
            },
            notificationEmail: 'admin@inist.fr',
            enrichmentBatchSize: '20',
            theme: 'nougat',
            front: {
                ...configTenant.front,
                theme: { for: 'nougat' },
            },
        });
    });
});
