import React, { useCallback, useEffect, type MouseEvent } from 'react';

import PrecomputedFormLogsDialogComponent from './PrecomputedLogsDialog';
import { FormProvider, useController, useForm } from 'react-hook-form';
import { TextField } from '@lodex/frontend-common/form-fields/TextField';
import { type State } from '../reducers';

import { launchPrecomputed, loadPrecomputed } from './index';
import { connect } from 'react-redux';
import { compose } from 'recompose';
import { fromPrecomputed, fromParsing } from '../selectors';
import { withRouter } from 'react-router';
import DescriptionIcon from '@mui/icons-material/Description';
import HubIcon from '@mui/icons-material/Hub';
import InventoryIcon from '@mui/icons-material/Inventory2';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import TableRowsIcon from '@mui/icons-material/TableRows';
import TuneIcon from '@mui/icons-material/Tune';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Breadcrumbs, Button, Link, Stack, Typography } from '@mui/material';
import {
    createPrecomputed,
    getPreviewPrecomputed,
    deletePrecomputed,
    updatePrecomputed,
} from '../api/precomputed';
import { getJobLogs } from '../api/job';
import {
    DEFAULT_TENANT,
    TaskStatus,
    type TaskStatusType,
    type NewPreComputation,
    toast,
} from '@lodex/common';
import { io } from 'socket.io-client';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { PrecomputedStatus } from './PrecomputedStatus';
import { RunButton } from './RunButton';
import { Link as RouterLink } from 'react-router-dom';
import { DownloadPrecomputedResultButton } from './DownloadPrecomputedResultButton';
import { ImportPrecomputedResult } from './ImportPrecomputedResult';
import { useCancelPrecomputation } from './useCancelPrecomputation';
import precomputers from '../../../../src/app/custom/precomputers/precomputers-catalog.json';
import {
    ActionDock,
    ColumnAutocomplete,
    DeleteButton,
    FormPage,
    FormSection,
    FormSections,
    ServiceCard,
    ServiceCatalogDialog,
    useServiceCatalog,
} from '../ui';
import EnrichmentPreview, {
    PreviewSummary,
} from '../enrichment/EnrichmentPreview';

const Hint = ({ children }: { children: React.ReactNode }) => (
    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
        {children}
    </Typography>
);

const SourceColumnsField = ({ options }: { options: string[] }) => {
    const { translate } = useTranslate();
    const { field, fieldState } = useController({
        name: 'sourceColumns',
        rules: {
            validate: (value?: string[]) =>
                value?.length ? undefined : translate('error_field_required'),
        },
    });
    return (
        <ColumnAutocomplete
            multiple
            label={translate('sourceColumns')}
            options={options}
            required
            value={field.value ?? []}
            onChange={field.onChange}
            error={fieldState.error?.message}
        />
    );
};

const neutralButtonSx = { borderColor: 'divider', color: 'text.primary' };

export type PrecomputedFormProps = {
    datasetFields: string[];
    formValues: NewPreComputation;
    history: {
        push: (path: string) => void;
    };
    initialValues?: {
        _id: string;
        status: TaskStatusType;
        jobId: string;
        startedAt: string;
        name: string;
        webServiceUrl: string;
        sourceColumns: string[];
        subPath: string;
        data: unknown;
    };
    onLaunchPrecomputed: (params: { id: string; action: string }) => void;
    onLoadPrecomputedData: () => void;
    isPrecomputedRunning: boolean;
    handleSubmit: () => void;
    submitting: boolean;
    children?: React.ReactNode;
    match: { params: { precomputedId?: string } };
};

export const PrecomputedForm = ({
    datasetFields,
    history,
    initialValues,
    onLaunchPrecomputed,
    onLoadPrecomputedData,
    isPrecomputedRunning,
    submitting,
}: PrecomputedFormProps) => {
    const { translate } = useTranslate();
    const [openCatalog, setOpenCatalog] = React.useState(false);
    const catalog = useServiceCatalog(precomputers, 'pc');
    const [openPrecomputedLogs, setOpenPrecomputedLogs] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [dataPreviewPrecomputed, setDataPreviewPrecomputed] = React.useState<
        Record<string, unknown>[]
    >([]);
    const [precomputedLogs, setPrecomputedLogs] = React.useState<string[]>([]);
    const [precomputedStatus, setPrecomputedStatus] = React.useState<
        TaskStatusType | undefined | ''
    >(initialValues?.status ?? '');

    const formMethods = useForm<NewPreComputation>({
        defaultValues: {
            name: initialValues?.name,
            webServiceUrl: initialValues?.webServiceUrl,
            sourceColumns: initialValues?.sourceColumns ?? [],
            subPath: initialValues?.subPath,
        },
        mode: 'onChange',
    });

    const { handleSubmit, watch, reset, formState } = formMethods;

    const sourceColumns = watch('sourceColumns');
    const webServiceUrl = watch('webServiceUrl');

    const isEditMode = !!initialValues?._id;

    useEffect(() => {
        if (initialValues?.status) {
            setPrecomputedStatus(initialValues.status);
        }
    }, [initialValues?.status]);

    const handleAddPrecomputed = async (formValues: NewPreComputation) => {
        const res = await createPrecomputed(formValues);
        if (res.response) {
            toast(translate('precomputed_added_success'), {
                type: 'success',
            });
            history.push(`/data/precomputed/${res.response._id}`);
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
    };

    const handleUpdatePrecomputed = async (formValues: NewPreComputation) => {
        if (!initialValues) {
            return;
        }
        const { data, ...precomputedDataToUpdate } = {
            ...initialValues,
            ...formValues,
        };
        const res = await updatePrecomputed(precomputedDataToUpdate);
        if (res.response) {
            toast(translate('precomputed_updated_success'), {
                type: 'success',
            });
            // the saved values are the new reference of the form
            reset(formValues);
            onLoadPrecomputedData();
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
    };

    const onSubmit = async (values: NewPreComputation) => {
        setIsLoading(true);
        if (isEditMode) {
            await handleUpdatePrecomputed(values);
        } else {
            await handleAddPrecomputed(values);
        }
        setIsLoading(false);
    };

    const handleDeletePrecomputed = async () => {
        if (!initialValues) {
            return;
        }
        setIsLoading(true);
        const res = await deletePrecomputed(initialValues?._id);
        if (res.response) {
            toast(translate('precomputed_deleted_success'), {
                type: 'success',
            });
            history.push('/data/precomputed');
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
        setIsLoading(false);
    };

    const handleBack = () => {
        history.push('/data/precomputed');
    };

    const handleLaunchPrecomputed = (event: MouseEvent) => {
        event.preventDefault();
        if (!initialValues) {
            return;
        }
        if (isPrecomputedRunning) {
            toast(translate('pending_precomputed'), {
                type: 'info',
            });
        }
        onLaunchPrecomputed({
            id: initialValues._id,
            action:
                precomputedStatus === TaskStatus.FINISHED
                    ? 'relaunch'
                    : 'launch',
        });
    };

    const handleGetLogs = useCallback(async () => {
        if (initialValues?.jobId) {
            getJobLogs(initialValues.jobId).then(
                (result: { response: { logs: string[] } }) => {
                    setPrecomputedLogs(result.response.logs.reverse());
                },
                () => {
                    toast(translate('logs_error'), {
                        type: 'error',
                    });
                },
            );
        }
    }, [initialValues, translate]);

    useEffect(() => {
        handleGetLogs();
        const socket = io();

        const tenant = sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;
        const dbName = sessionStorage.getItem('lodex-dbName');
        socket.on(
            `${dbName}_${tenant}-precomputed-job-${initialValues?.jobId}`,
            (data) => {
                if (Array.isArray(data)) {
                    setPrecomputedLogs((currentState) => [
                        ...data,
                        ...currentState,
                    ]);
                } else {
                    setPrecomputedLogs((currentState) => [
                        data,
                        ...currentState,
                    ]);
                }
            },
        );
        socket.on('${tenant}-connect_error', () => {
            handleGetLogs();
        });
        return () => {
            socket.disconnect();
        };
    }, [handleGetLogs, initialValues?.jobId]);

    useEffect(() => {
        if (!sourceColumns?.length) {
            setDataPreviewPrecomputed([]);
            return;
        }
        let isCurrent = true;
        getPreviewPrecomputed({ sourceColumns }).then(
            (res: { response?: Record<string, unknown>[] }) => {
                // an older request must not overwrite a newer preview
                if (isCurrent) {
                    setDataPreviewPrecomputed(res.response ?? []);
                }
            },
        );
        return () => {
            isCurrent = false;
        };
    }, [sourceColumns]);

    const cancelPrecomputation = useCancelPrecomputation();

    const isRunning =
        precomputedStatus === TaskStatus.IN_PROGRESS ||
        precomputedStatus === TaskStatus.PENDING;
    const isCancelable =
        precomputedStatus === TaskStatus.IN_PROGRESS ||
        precomputedStatus === TaskStatus.ON_HOLD;
    // the values of the source columns, joined as the archive lines
    const previewLines = dataPreviewPrecomputed.map((line) =>
        Object.values(line)
            .map((value) =>
                value !== undefined ? JSON.stringify(value) : 'undefined',
            )
            .join(' | '),
    );

    return (
        <FormProvider {...formMethods}>
            <FormPage
                onSubmit={handleSubmit(onSubmit)}
                dock={
                    <ActionDock
                        isDirty={formState.isDirty}
                        onCancel={() => reset()}
                        isSaveDisabled={submitting || isLoading || isRunning}
                        idleAction={
                            <Button variant="outlined" onClick={handleBack}>
                                {translate('back')}
                            </Button>
                        }
                        preview={{
                            title: translate('value_preview_title'),
                            summary: <PreviewSummary lines={previewLines} />,
                            content: (
                                <EnrichmentPreview
                                    lines={previewLines}
                                    sourceColumn={sourceColumns?.join(' | ')}
                                    description={translate(
                                        'precomputed_preview_description',
                                    )}
                                />
                            ),
                        }}
                    />
                }
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1.5}
                    sx={{ mb: 1.5 }}
                >
                    <Breadcrumbs
                        separator={<NavigateNextIcon fontSize="small" />}
                        sx={{
                            flex: '1 1 240px',
                            minWidth: 0,
                            fontSize: 13,
                            color: 'text.secondary',
                        }}
                    >
                        <Link
                            component={RouterLink}
                            to="/data/precomputed"
                            underline="hover"
                            color="primary.dark"
                        >
                            {translate('precomputed')}
                        </Link>
                        <Typography
                            component="h1"
                            sx={{
                                fontSize: 'inherit',
                                fontWeight: 500,
                                color: 'text.primary',
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {initialValues?.name ||
                                translate('new_precomputed')}
                        </Typography>
                    </Breadcrumbs>
                    {isEditMode && (
                        <Stack
                            direction="row"
                            alignItems="center"
                            flexWrap="wrap"
                            gap={1}
                        >
                            <PrecomputedStatus
                                status={precomputedStatus}
                                startedAt={initialValues.startedAt}
                            />
                            {isCancelable && (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    onClick={() =>
                                        cancelPrecomputation(initialValues._id)
                                    }
                                >
                                    {translate('cancel_precomputation')}
                                </Button>
                            )}
                            <Button
                                size="small"
                                variant="outlined"
                                color="inherit"
                                startIcon={<DescriptionIcon />}
                                onClick={() => setOpenPrecomputedLogs(true)}
                                sx={neutralButtonSx}
                            >
                                {translate('see_logs')}
                            </Button>
                            <RunButton
                                handleLaunchPrecomputed={
                                    handleLaunchPrecomputed
                                }
                                precomputedStatus={precomputedStatus}
                            />
                            <DeleteButton
                                onConfirm={handleDeletePrecomputed}
                                disabled={isRunning || isLoading}
                                confirmTitle={translate(
                                    'confirm_precomputed_deletion_title',
                                )}
                                confirmDescription={translate(
                                    'confirm_precomputed_deletion_description',
                                )}
                            />
                            <PrecomputedFormLogsDialogComponent
                                isOpen={openPrecomputedLogs}
                                logs={precomputedLogs}
                                handleClose={() =>
                                    setOpenPrecomputedLogs(false)
                                }
                            />
                        </Stack>
                    )}
                </Stack>

                <FormSections>
                    <FormSection
                        title={translate('general')}
                        icon={<TuneIcon />}
                    >
                        <TextField
                            name="name"
                            label={translate('fieldName')}
                            required
                            fullWidth
                            validate={(value) => {
                                if (!value) {
                                    return translate('error_field_required');
                                }
                            }}
                        />
                    </FormSection>

                    <FormSection
                        title={translate('source_columns_section')}
                        icon={<TableRowsIcon />}
                    >
                        <SourceColumnsField options={datasetFields} />
                        <Hint>{translate('precomputed_sent_data_hint')}</Hint>
                    </FormSection>

                    <FormSection
                        title={translate('web_service')}
                        icon={<HubIcon />}
                    >
                        <ServiceCard
                            url={webServiceUrl}
                            catalog={catalog}
                            onBrowse={() => setOpenCatalog(true)}
                        />
                        <TextField
                            name="webServiceUrl"
                            label={translate('webServiceUrl')}
                            required
                            fullWidth
                            validate={(value) => {
                                if (!value) {
                                    return translate('error_field_required');
                                }
                            }}
                        />
                        <Hint>
                            {translate('precomputed_callback_hint', {
                                path: '/webhook/compute_webservice/',
                            })}
                        </Hint>
                        <ServiceCatalogDialog
                            isOpen={openCatalog}
                            handleClose={() => setOpenCatalog(false)}
                            title={translate('precomputed_catalog_title')}
                            catalog={catalog}
                        />
                    </FormSection>

                    {isEditMode && (
                        <FormSection
                            title={translate('precomputed_results')}
                            icon={<InventoryIcon />}
                        >
                            {precomputedStatus === TaskStatus.FINISHED ? (
                                <Stack direction="row" flexWrap="wrap" gap={1}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="inherit"
                                        startIcon={<VisibilityIcon />}
                                        component={RouterLink}
                                        to={`/data/existing/precomputation?precomputation=${initialValues._id}`}
                                        sx={neutralButtonSx}
                                    >
                                        {translate('see_data')}
                                    </Button>
                                    <DownloadPrecomputedResultButton
                                        precomputedId={initialValues._id}
                                    />
                                </Stack>
                            ) : (
                                <Hint>
                                    {translate('precomputed_no_result')}
                                </Hint>
                            )}
                            <Stack
                                direction="row"
                                alignItems="center"
                                flexWrap="wrap"
                                gap={1}
                            >
                                <Hint>
                                    {translate('precomputed_import_hint')}
                                </Hint>
                                <ImportPrecomputedResult
                                    precomputed={initialValues}
                                />
                            </Stack>
                        </FormSection>
                    )}
                </FormSections>
            </FormPage>
        </FormProvider>
    );
};

export const PrecomputedFormLoading = ({
    initialValues,
    match,
    ...props
}: PrecomputedFormProps) => {
    if (match.params.precomputedId && !initialValues) {
        return null;
    }

    return (
        <PrecomputedForm
            {...props}
            initialValues={initialValues}
            match={match}
        />
    );
};

const mapStateToProps = (
    state: State,
    {
        match,
    }: {
        match: { params: { precomputedId: string } };
    },
) => ({
    initialValues: fromPrecomputed
        .precomputed(state)
        .find((precomputed) => precomputed._id === match.params.precomputedId),
    datasetFields: fromParsing.getParsedExcerptColumns(state),
    isPrecomputedRunning: !!fromPrecomputed
        .precomputed(state)
        .find(
            (precomputedData) =>
                precomputedData.status === TaskStatus.IN_PROGRESS,
        ),
});
const mapDispatchToProps = {
    onLaunchPrecomputed: launchPrecomputed,
    onLoadPrecomputedData: loadPrecomputed,
};

export default compose<PrecomputedFormProps, Record<string, never>>(
    withRouter,
    connect(mapStateToProps, mapDispatchToProps),
)(PrecomputedFormLoading);
