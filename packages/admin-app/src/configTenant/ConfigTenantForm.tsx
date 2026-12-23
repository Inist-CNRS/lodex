import { Box, Stack, Switch, Tooltip, Typography } from '@mui/material';

import CloudSyncOutlinedIcon from '@mui/icons-material/CloudSyncOutlined';
import DataObjectOutlinedIcon from '@mui/icons-material/DataObjectOutlined';
import HelpIcon from '@mui/icons-material/HelpOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import { useId, type ReactNode } from 'react';
import { useForm, useStore } from '@tanstack/react-form';
import { connect } from 'react-redux';
import { z } from 'zod';
import { loadConfigTenant } from './index';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AdminOnlyAlert from '@lodex/frontend-common/components/AdminOnlyAlert';
import Loading from '@lodex/frontend-common/components/Loading';
import { TextField } from '@lodex/frontend-common/components/TextField';
import {
    ActionDock,
    FormPage,
    FormSection,
    FormSections,
    PageHeader,
} from '../ui';
import { ConfigField } from './fields/ConfigField';
import { SiteOverviewSection } from './SiteOverviewSection';
import {
    useGetAvailableThemes,
    type AvailableTheme,
} from './useGetAvailableThemes';
import { ThemeRadioCards } from './ThemeRadioCards';
import { useSiteModelTheme } from './useSiteModelTheme';
import { useGetConfigTenant } from './useGetConfigTenant';
import { useUpdateConfigTenant } from './useUpdateConfigTenant';

const configTenantSchema = z.object({
    config: z.looseObject({}, { error: 'error_invalid_json' }),
    enableAutoPublication: z.boolean(),
    userAuth: z.object({
        active: z.boolean(),
        password: z.string().min(1, { error: 'error_required' }),
        username: z.string().min(1, { error: 'error_required' }),
    }),
    contributorAuth: z
        .object({
            active: z.boolean(),
            password: z.string().min(1, { error: 'error_required' }),
            username: z.string().min(1, { error: 'error_required' }),
        })
        .optional(),
    antispamFilter: z.discriminatedUnion('active', [
        z.object({
            active: z.literal(true),
            recaptchaClientKey: z
                .string({ error: 'error_required' })
                .trim()
                .min(1, { error: 'error_required' }),
            recaptchaSecretKey: z
                .string({ error: 'error_required' })
                .trim()
                .min(1, { error: 'error_required' }),
        }),
        z.object({
            active: z.literal(false),
            recaptchaClientKey: z.string().trim().min(0).nullish(),
            recaptchaSecretKey: z.string().trim().min(0).nullish(),
        }),
    ]),
    theme: z.string().min(1, { error: 'error_required' }),
    enrichmentBatchSize: z.coerce.number<number>(),
    notificationEmail: z.email({ error: 'error_invalid_email' }).nullish(),
});
type Config = z.infer<typeof configTenantSchema>;
// the form of the page, as its sub-components see it
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyForm = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyField = any;

// two fields side by side, stacked on a phone
const twoFieldsSx = {
    display: 'grid',
    gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' },
    gap: 1.5,
};

const Hint = ({ children }: { children: ReactNode }) => (
    <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        {children}
    </Typography>
);

// a switch named as its section, and what it does
const SwitchRow = ({
    label,
    checked,
    onChange,
    description,
}: {
    label: string;
    checked: boolean;
    onChange(checked: boolean): void;
    description: string;
}) => (
    <Stack direction="row" alignItems="center" gap={1}>
        <Switch
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            inputProps={{ 'aria-label': label }}
            sx={{ ml: -1 }}
        />
        <Typography sx={{ fontSize: 16 }}>{description}</Typography>
    </Stack>
);

// who may access or annotate: a switch, then the credentials it asks for
const AuthBlock = ({
    form,
    name,
    label,
    help,
    isActive,
}: {
    form: AnyForm;
    name: 'userAuth' | 'contributorAuth';
    label: string;
    help: string;
    isActive: boolean;
}) => {
    const { translate } = useTranslate();
    const labelId = useId();
    return (
        // no frame: the switch heads its fields, the gap of the section
        // separates the two blocks
        <Stack gap={1}>
            <Stack direction="row" alignItems="center" gap={0.5}>
                <form.Field name={`${name}.active`}>
                    {(field: AnyField) => (
                        <Switch
                            checked={!!field.state.value}
                            onChange={(event) =>
                                field.handleChange(event.target.checked)
                            }
                            inputProps={{ 'aria-labelledby': labelId }}
                            sx={{ ml: -1 }}
                        />
                    )}
                </form.Field>
                <Typography id={labelId} sx={{ fontSize: 16, fontWeight: 600 }}>
                    {label}
                </Typography>
                <Tooltip title={help}>
                    <HelpIcon
                        aria-label={help}
                        sx={{ fontSize: 16, color: 'text.secondary' }}
                    />
                </Tooltip>
            </Stack>
            <Box sx={twoFieldsSx}>
                <TextField
                    label={translate('Username')}
                    name={`${name}.username`}
                    form={form}
                    disabled={!isActive}
                />
                <TextField
                    label={translate('Password')}
                    name={`${name}.password`}
                    form={form}
                    disabled={!isActive}
                />
            </Box>
        </Stack>
    );
};

interface ConfigTenantFormViewProps {
    initialConfig: Config & { _id: string };
    availableThemes: AvailableTheme[];
    // the theme recommended by the model of a site generated by the wizard
    recommendedTheme?: string;
    handleSave(...args: unknown[]): unknown;
    isSubmitting?: boolean;
}

export const ConfigTenantFormView = ({
    initialConfig: {
        _id,
        enableAutoPublication,
        userAuth,
        contributorAuth,
        theme,
        antispamFilter,
        enrichmentBatchSize,
        notificationEmail,
        ...config
    },
    availableThemes,
    recommendedTheme,
    handleSave,
    isSubmitting,
}: ConfigTenantFormViewProps) => {
    const { translate } = useTranslate();

    const form = useForm<
        Config & {
            _id?: string;
        }
    >({
        defaultValues: {
            _id,
            enableAutoPublication,
            userAuth,
            contributorAuth,
            // configs created before the theme or the antispam filter existed
            // lack them, and the schema then refuses to submit without any
            // visible error
            theme: theme ?? 'default',
            antispamFilter: antispamFilter ?? {
                active: false,
                recaptchaClientKey: null,
                recaptchaSecretKey: null,
            },
            enrichmentBatchSize,
            notificationEmail,
            config,
        },

        onSubmit: async ({ value }) => {
            const {
                enableAutoPublication,
                userAuth,
                contributorAuth,
                theme,
                antispamFilter,
                enrichmentBatchSize,
                _id,
                notificationEmail,
                config,
            } = value;

            try {
                await handleSave({
                    ...config,
                    _id,
                    enableAutoPublication,
                    userAuth,
                    contributorAuth,
                    theme,
                    antispamFilter,
                    enrichmentBatchSize,
                    notificationEmail,
                });
            } catch {
                // the error is told by a toast: the changes stay to retry
                return;
            }
            // the page stays: the saved values are the new reference
            form.reset(value);
        },
        validators: {
            onChange: configTenantSchema,
        },
    });

    const userAuthActive = useStore(form.store, (state) => {
        return state.values.userAuth.active;
    });

    const currentConfig = useStore(form.store, (state) => {
        return state.values.config;
    });

    const contributorAuthActive = useStore(form.store, (state) => {
        return state.values.contributorAuth?.active;
    });

    const antispamFilterActive = useStore(form.store, (state) => {
        return state.values.antispamFilter?.active;
    });

    const isFormModified = useStore(form.store, (state) => {
        return state.isDirty;
    });

    // the theme rewrites front.theme in the JSON of the configuration
    const handleThemeChange = (theme: string) => {
        const themeValue = availableThemes.find(
            (value) => value.value === theme,
        );
        const configToUpdate =
            // ConfigField stores 'invalid_json' when the JSON cannot be parsed
            (currentConfig as unknown) === 'invalid_json'
                ? config
                : currentConfig;

        form.setFieldValue('config', {
            ...(configToUpdate || {}),
            front: {
                // @ts-expect-error TS2339
                ...(configToUpdate?.front || {}),
                theme: themeValue!.defaultVariables,
            },
        });
        // @ts-expect-error TS2554
        form.validateField('config');
    };

    return (
        <FormPage
            onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                form.handleSubmit();
            }}
            dock={
                <ActionDock
                    isDirty={isFormModified}
                    onCancel={() => form.reset()}
                    isSaveDisabled={isSubmitting}
                    isCancelDisabled={isSubmitting}
                />
            }
        >
            <PageHeader
                icon={<SettingsOutlinedIcon />}
                title={translate('config_tenant')}
            />
            <FormSections>
                <SiteOverviewSection />

                <FormSection
                    title={translate('enableAutoPublication')}
                    icon={<CloudSyncOutlinedIcon fontSize="small" />}
                >
                    <form.Field name="enableAutoPublication">
                        {(field) => (
                            <SwitchRow
                                label={translate('enableAutoPublication')}
                                checked={field.state.value}
                                onChange={(checked) =>
                                    field.handleChange(checked)
                                }
                                description={translate(
                                    'enableAutoPublication_description',
                                )}
                            />
                        )}
                    </form.Field>
                </FormSection>

                <FormSection
                    title={translate('user_auth')}
                    icon={<LockOutlinedIcon fontSize="small" />}
                >
                    {/* two blocks: further apart than the fields of a block */}
                    <Stack gap={3}>
                        <AuthBlock
                            form={form}
                            name="userAuth"
                            label={translate('user')}
                            help={translate('user_auth_help')}
                            isActive={userAuthActive}
                        />
                        <AuthBlock
                            form={form}
                            name="contributorAuth"
                            label={translate('contributor')}
                            help={translate('contributor_auth_help')}
                            isActive={!!contributorAuthActive}
                        />
                    </Stack>
                    <Stack
                        direction="row"
                        gap={1}
                        sx={{ fontSize: 16, color: 'text.secondary' }}
                    >
                        {userAuthActive ? (
                            <LockOutlinedIcon sx={{ fontSize: 16, mt: 0.25 }} />
                        ) : (
                            <PublicOutlinedIcon
                                sx={{ fontSize: 16, mt: 0.25 }}
                            />
                        )}
                        <span>
                            {translate(
                                userAuthActive
                                    ? 'instance_is_private'
                                    : 'instance_is_public',
                            )}{' '}
                            {translate(
                                contributorAuthActive
                                    ? 'only_contributor_can_annotate'
                                    : 'everyone_can_contribute',
                            )}
                        </span>
                    </Stack>
                </FormSection>

                <FormSection
                    title={translate('notifications')}
                    icon={<NotificationsOutlinedIcon fontSize="small" />}
                >
                    <Box sx={{ maxWidth: 480 }}>
                        <TextField
                            label={translate('notification_email')}
                            name="notificationEmail"
                            form={form}
                            type="email"
                            helperText={translate('notification_email_help')}
                        />
                    </Box>
                </FormSection>

                <FormSection
                    titleId="theme"
                    title={translate('theme')}
                    icon={<PaletteOutlinedIcon fontSize="small" />}
                >
                    <form.Field name="theme">
                        {(field) => (
                            <ThemeRadioCards
                                themes={availableThemes}
                                value={field.state.value}
                                recommended={recommendedTheme}
                                labelledBy="theme"
                                onChange={(theme) => {
                                    field.handleChange(theme);
                                    handleThemeChange(theme);
                                }}
                            />
                        )}
                    </form.Field>
                </FormSection>

                <FormSection
                    title={translate('antispam_filter')}
                    icon={<ShieldOutlinedIcon fontSize="small" />}
                >
                    <form.Field name="antispamFilter.active">
                        {(field) => (
                            <SwitchRow
                                label={translate('antispam_filter')}
                                checked={field.state.value}
                                onChange={(checked) => {
                                    field.handleChange(checked);
                                    if (!checked) {
                                        // @ts-expect-error TS2554
                                        form.validateField(
                                            'antispamFilter.recaptchaClientKey',
                                        );
                                        // @ts-expect-error TS2554
                                        form.validateField(
                                            'antispamFilter.recaptchaSecretKey',
                                        );
                                    }
                                }}
                                description={translate(
                                    'antispam_filter_description',
                                )}
                            />
                        )}
                    </form.Field>
                    <Box sx={twoFieldsSx}>
                        <TextField
                            label={translate('recaptcha_client_key')}
                            name="antispamFilter.recaptchaClientKey"
                            form={form}
                            disabled={!antispamFilterActive}
                        />
                        <TextField
                            label={translate('recaptcha_secret_key')}
                            name="antispamFilter.recaptchaSecretKey"
                            form={form}
                            disabled={!antispamFilterActive}
                            type="password"
                        />
                    </Box>
                    <Hint>{translate('recaptcha_test_configuration')}</Hint>
                </FormSection>

                <FormSection
                    title={translate('other')}
                    icon={<TuneOutlinedIcon fontSize="small" />}
                >
                    <Box sx={{ maxWidth: 220 }}>
                        <TextField
                            label={translate('enrichment_batch_size')}
                            name="enrichmentBatchSize"
                            form={form}
                            type="number"
                        />
                    </Box>
                </FormSection>

                <FormSection
                    title={translate('config_advanced')}
                    description={translate('config_advanced_description')}
                    icon={<DataObjectOutlinedIcon fontSize="small" />}
                >
                    <form.Field name="config">
                        {(field) => (
                            // @ts-expect-error TS2322
                            <ConfigField field={field} form={form} />
                        )}
                    </form.Field>
                </FormSection>
            </FormSections>
        </FormPage>
    );
};

interface ConfigTenantFormProps {
    loadConfigTenant(...args: unknown[]): unknown;
}

export const ConfigTenantForm = ({
    loadConfigTenant,
}: ConfigTenantFormProps) => {
    const { translate } = useTranslate();

    const { data, error, isLoading } = useGetConfigTenant();
    const availableThemesResponse = useGetAvailableThemes();
    // not waited for: the tag appears once the site model is known
    const siteModelTheme = useSiteModelTheme();

    const { handleUpdateConfigTenant, isSubmitting } = useUpdateConfigTenant();

    if (isLoading || availableThemesResponse.isLoading) {
        return <Loading>{translate('loading')}</Loading>;
    }

    if (error) {
        console.error(error);
        return (
            <AdminOnlyAlert>
                {translate('config_tenant_query_error')}
            </AdminOnlyAlert>
        );
    }
    if (availableThemesResponse.error) {
        console.error(availableThemesResponse.error);
        return (
            <AdminOnlyAlert>
                {translate('available_themes_query_error')}
            </AdminOnlyAlert>
        );
    }

    return (
        <ConfigTenantFormView
            initialConfig={data}
            availableThemes={availableThemesResponse.data ?? []}
            recommendedTheme={siteModelTheme}
            handleSave={async (data) => {
                await handleUpdateConfigTenant(data);
                // update configTenant in redux store
                loadConfigTenant();
            }}
            isSubmitting={isSubmitting}
        />
    );
};

const mapStateToProps = () => ({});
const mapDispatchToProps = {
    loadConfigTenant: loadConfigTenant,
};

export default connect(mapStateToProps, mapDispatchToProps)(ConfigTenantForm);
