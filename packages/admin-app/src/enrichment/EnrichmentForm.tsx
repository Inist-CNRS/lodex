import { labelByStatus, TaskStatus, toast } from '@lodex/common';
import FormSourceCodeField from '@lodex/frontend-common/components/FormSourceCodeField';
import { AutoCompleteField } from '@lodex/frontend-common/form-fields/AutoCompleteField.tsx';
import { TextField } from '@lodex/frontend-common/form-fields/TextField';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import CodeIcon from '@mui/icons-material/Code';
import DescriptionIcon from '@mui/icons-material/Description';
import HubIcon from '@mui/icons-material/Hub';
import ListAltIcon from '@mui/icons-material/ListAlt';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import TableRowsIcon from '@mui/icons-material/TableRows';
import TuneIcon from '@mui/icons-material/Tune';
import {
    alpha,
    Box,
    Breadcrumbs,
    Button,
    LinearProgress,
    Link,
    ListItem,
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { useDebouncedValue } from '@tanstack/react-pacer/debouncer';
import React, {
    useCallback,
    useEffect,
    useId,
    useMemo,
    type ReactNode,
} from 'react';
import { FormProvider, useController, useForm } from 'react-hook-form';
import { connect } from 'react-redux';
import { withRouter } from 'react-router';
import { Link as RouterLink } from 'react-router-dom';
import { compose } from 'recompose';
import { createEnrichment, updateEnrichment } from '../api/enrichment';
import { getJobLogs } from '../api/job';
import type { State } from '../reducers';
import { fromEnrichments } from '../selectors';
import {
    ActionDock,
    ColumnAutocomplete,
    FormPage,
    FormSection,
    FormSections,
} from '../ui';
import { DeleteEnrichmentButton } from './DeleteEnrichmentButton';
import EnrichmentCatalogConnected, {
    ServiceIcon,
    useEnrichmentCatalog,
} from './EnrichmentCatalog';
import { EnrichmentErrors } from './EnrichmentErrors';
import EnrichmentLogsDialogComponent from './EnrichmentLogsDialog';
import EnrichmentPreview, { PreviewSummary } from './EnrichmentPreview';
import EnrichmentStatus from './EnrichmentStatus';
import {
    launchEnrichment,
    loadEnrichments,
    retryEnrichment,
    type Enrichment,
} from './index';
import RunButton from './RunButton';
import { useListDataSource } from './useListDataSource.tsx';
import {
    usePreviewDataSource,
    type UsePreviewDataSourceParams,
} from './usePreviewDataSource.tsx';

const Hint = ({ children }: { children: ReactNode }) => (
    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
        {children}
    </Typography>
);

// A column of the data source, searchable among hundreds
const ColumnField = ({
    name,
    label,
    options,
    required = false,
    disabled = false,
    onChange,
}: {
    name: 'sourceColumn' | 'subPath';
    label: string;
    options: string[];
    required?: boolean;
    disabled?: boolean;
    onChange?(): void;
}) => {
    const { translate } = useTranslate();
    const { field, fieldState } = useController({
        name,
        rules: {
            required: required ? translate('error_field_required') : false,
        },
    });
    return (
        <ColumnAutocomplete
            label={label}
            options={options}
            required={required}
            disabled={disabled}
            value={field.value || null}
            onChange={(value) => {
                onChange?.();
                field.onChange(value ?? '');
            }}
            // set once the field changed or a save was tried
            error={fieldState.error?.message}
        />
    );
};

// The chosen web service, from the catalog or typed by hand
const ServiceCard = ({ url, onBrowse }: { url?: string; onBrowse(): void }) => {
    const { translate } = useTranslate();
    const { items, categories } = useEnrichmentCatalog();
    const service = url ? items.find((item) => item.id === url) : undefined;
    const [title, description] = service
        ? [service.title, service.description]
        : url
          ? [
                translate('service_off_catalog'),
                translate('service_off_catalog_hint'),
            ]
          : [
                translate('no_service_chosen'),
                translate('no_service_chosen_hint'),
            ];
    return (
        <Stack
            direction="row"
            alignItems="center"
            flexWrap="wrap"
            gap={1.5}
            sx={{
                p: 1.25,
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                backgroundColor: 'common.white',
            }}
        >
            <ServiceIcon isMuted={!service} />
            <Stack gap={0.25} sx={{ flex: '1 1 200px', minWidth: 0 }}>
                <Typography sx={{ fontWeight: 500, fontSize: 13 }}>
                    {title}
                </Typography>
                <Typography
                    sx={{
                        fontSize: 12,
                        color: 'text.secondary',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}
                >
                    {description}
                </Typography>
                {service && (
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                        {
                            categories.find(({ id }) => id === service.category)
                                ?.label
                        }
                    </Typography>
                )}
            </Stack>
            <Button
                size="small"
                variant={service ? 'outlined' : 'contained'}
                startIcon={<ListAltIcon />}
                onClick={onBrowse}
            >
                {translate(service ? 'change' : 'browse_catalog')}
            </Button>
        </Stack>
    );
};

type NewEnrichment = Omit<Partial<Enrichment>, '_id'>;

export type EnrichmentFormProps = {
    history: {
        push: (path: string) => void;
    };
    initialValues?: Partial<Enrichment>;
    match: string;
    onLaunchEnrichment: (params: { id: string }) => void;
    onLoadEnrichments: () => void;
    onRetryEnrichment: (params: { id: string }) => void;
    isEnrichmentRunning?: boolean;
};

export const EnrichmentForm = ({
    history,
    initialValues,
    onLoadEnrichments,
    onRetryEnrichment,
}: EnrichmentFormProps) => {
    const enrichmentId = initialValues?._id;

    const { translate } = useTranslate();

    const formMethods = useForm<NewEnrichment>({
        defaultValues: initialValues,
        mode: 'onChange',
    });

    const { handleSubmit, watch, setValue, reset, formState } = formMethods;
    const formValues = watch();

    const {
        isDataSourceListPending,
        dataSources,
        getDataSourceById,
        getDataSourceLabel,
    } = useListDataSource();

    const selectedDataSource = useMemo(() => {
        return formValues?.dataSource
            ? getDataSourceById(formValues?.dataSource)
            : undefined;
    }, [formValues?.dataSource, getDataSourceById]);

    const datasetFields = useMemo(() => {
        return selectedDataSource?.columns.map((column) => column.name) ?? [];
    }, [selectedDataSource]);

    const selectedColumn = useMemo(() => {
        return formValues?.sourceColumn && selectedDataSource
            ? selectedDataSource.columns.find(
                  (col) => col.name === formValues.sourceColumn,
              )
            : undefined;
    }, [formValues?.sourceColumn, selectedDataSource]);

    const subPathOptions = useMemo(() => {
        return selectedColumn?.subPaths ?? [];
    }, [selectedColumn]);

    const [debouncedFormValues] = useDebouncedValue<
        NewEnrichment,
        UsePreviewDataSourceParams
    >(formValues, {
        wait: 300,
    });

    const previewDataSourceParams = useMemo(() => {
        if (debouncedFormValues?.advancedMode) {
            return {
                dataSource: selectedDataSource,
                rule: debouncedFormValues?.rule,
            };
        }
        return {
            dataSource: selectedDataSource,
            sourceColumn: debouncedFormValues?.sourceColumn,
            subPath: debouncedFormValues?.subPath,
        };
    }, [debouncedFormValues, selectedDataSource]);

    const { previewData, isPreviewPending } = usePreviewDataSource(
        previewDataSourceParams,
    );

    const handleDataSourceChange = (value: string) => {
        setValue('dataSource', value);
    };

    const [openCatalog, setOpenCatalog] = React.useState(false);
    const modeLabelId = useId();
    const [openEnrichmentLogs, setOpenEnrichmentLogs] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);

    const [enrichmentLogs, setEnrichmentLogs] = React.useState<string[]>([]);

    const handleAddEnrichment = async (enrichment: NewEnrichment) => {
        const res = await createEnrichment(enrichment);
        if (res.response) {
            toast(translate('enrichment_added_success'), {
                type: 'success',
            });
            history.push(`/data/enrichment/${res.response._id}`);
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
    };

    const handleUpdateEnrichment = async (enrichment: NewEnrichment) => {
        const res = await updateEnrichment({
            ...initialValues,
            ...enrichment,
        });
        if (res.response) {
            toast(translate('enrichment_updated_success'), {
                type: 'success',
            });
            // the saved values are the new reference of the form
            reset(enrichment);
            onLoadEnrichments();
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
    };

    const onSubmit = async (enrichment: NewEnrichment) => {
        setIsLoading(true);
        if (enrichmentId) {
            await handleUpdateEnrichment(enrichment);
        } else {
            await handleAddEnrichment(enrichment);
        }
        setIsLoading(false);
    };

    const handleBack = () => {
        history.push('/data/enrichment');
    };

    const handleGetLogs = useCallback(async () => {
        if (initialValues?.jobId) {
            getJobLogs(initialValues.jobId as string).then(
                (result: {
                    response: {
                        logs: string[];
                    };
                }) => {
                    setEnrichmentLogs(result.response.logs.reverse());
                },
                () => {
                    toast(translate('logs_error'), {
                        type: 'error',
                    });
                },
            );
        }
    }, [initialValues?.jobId, translate]);

    useEffect(() => {
        handleGetLogs();
    }, [handleGetLogs, initialValues?.status]);

    const isRunning =
        initialValues?.status === TaskStatus.IN_PROGRESS ||
        initialValues?.status === TaskStatus.PENDING;
    const isAdvancedMode = !!formValues?.advancedMode;
    const previewLines = previewData.map((line: unknown) =>
        // undefined is sent as a string, only used for the preview
        line === 'undefined' ? line : JSON.stringify(line),
    );

    return (
        <FormProvider {...formMethods}>
            <FormPage
                component="form"
                // the errors are shown by the fields, not by the browser
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                dock={
                    <ActionDock
                        isDirty={formState.isDirty}
                        onCancel={() => reset()}
                        // a submit button: Enter in a field saves too. Not
                        // disabled while invalid: the click shows what is missing
                        isSaveDisabled={isLoading || isRunning}
                        idleAction={
                            <Button variant="outlined" onClick={handleBack}>
                                {translate('back')}
                            </Button>
                        }
                        preview={{
                            title: translate('value_preview_title'),
                            summary: (
                                <PreviewSummary
                                    isPending={isPreviewPending}
                                    lines={previewLines}
                                />
                            ),
                            content: (
                                <EnrichmentPreview
                                    isPending={isPreviewPending}
                                    lines={previewLines}
                                    sourceColumn={selectedColumn?.name}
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
                            to="/data/enrichment"
                            underline="hover"
                            color="primary.dark"
                        >
                            {translate('enrichment')}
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
                            {initialValues?.name || translate('new_enrichment')}
                        </Typography>
                    </Breadcrumbs>
                    {enrichmentId && (
                        <Stack
                            direction="row"
                            alignItems="center"
                            flexWrap="wrap"
                            gap={1}
                        >
                            <EnrichmentStatus id={enrichmentId} />
                            {!!initialValues.errorCount && (
                                <EnrichmentErrors
                                    errorCount={initialValues.errorCount}
                                    onRetry={() =>
                                        onRetryEnrichment({ id: enrichmentId })
                                    }
                                />
                            )}
                            <Button
                                size="small"
                                variant="outlined"
                                color="inherit"
                                startIcon={<DescriptionIcon />}
                                onClick={() => setOpenEnrichmentLogs(true)}
                                sx={{
                                    borderColor: 'divider',
                                    color: 'text.primary',
                                }}
                            >
                                {translate('see_logs')}
                            </Button>
                            <RunButton id={enrichmentId} variant="contained" />
                            <DeleteEnrichmentButton
                                disabled={isRunning || isLoading}
                                id={enrichmentId}
                                onDeleteStart={() => setIsLoading(true)}
                                onDeleteEnd={() => setIsLoading(false)}
                                history={history}
                            />
                            <EnrichmentLogsDialogComponent
                                isOpen={openEnrichmentLogs}
                                logs={enrichmentLogs}
                                handleClose={() => setOpenEnrichmentLogs(false)}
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
                                    return translate('This field is required');
                                }
                            }}
                        />
                        <AutoCompleteField
                            clearIdentifier={() => {
                                handleDataSourceChange('');
                            }}
                            options={dataSources}
                            name="dataSource"
                            label={translate('dataSource')}
                            required
                            disabled={isDataSourceListPending}
                            value={formValues?.dataSource ?? ''}
                            onChange={(_, newValue) => {
                                handleDataSourceChange(newValue);
                            }}
                            getOptionLabel={getDataSourceLabel}
                            renderOption={(props, option) => {
                                const dataSource = getDataSourceById(option);
                                if (!dataSource) {
                                    return null;
                                }

                                const statusLabel = dataSource.isEmpty
                                    ? 'enrichment_status_empty'
                                    : dataSource.status &&
                                        dataSource.status !==
                                            TaskStatus.FINISHED
                                      ? labelByStatus[dataSource.status ?? '']
                                      : null;
                                return (
                                    <ListItem
                                        {...props}
                                        key={dataSource.id}
                                        disabled={dataSource.isEmpty}
                                    >
                                        <Typography>
                                            {dataSource.name}{' '}
                                            {statusLabel &&
                                                `(${translate(statusLabel)})`}
                                        </Typography>
                                    </ListItem>
                                );
                            }}
                        />
                        {/* here and not in the sections it changes, so
                            that it stays in place when the mode changes */}
                        <Stack gap={0.625}>
                            <Typography
                                id={modeLabelId}
                                sx={{ fontSize: 12, color: 'text.secondary' }}
                            >
                                {translate('enrichment_mode')}
                            </Typography>
                            <ToggleButtonGroup
                                aria-labelledby={modeLabelId}
                                exclusive
                                size="small"
                                value={isAdvancedMode}
                                onChange={(_, value: boolean | null) => {
                                    if (value !== null) {
                                        setValue('advancedMode', value, {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        });
                                    }
                                }}
                                sx={{
                                    alignSelf: 'flex-start',
                                    '& .MuiToggleButton-root': {
                                        fontSize: 12.5,
                                        py: 0.625,
                                        px: 1.5,
                                    },
                                    '& .Mui-selected.Mui-selected': {
                                        fontWeight: 500,
                                        color: 'primary.dark',
                                        backgroundColor: (theme) =>
                                            alpha(
                                                theme.palette.primary.main,
                                                0.14,
                                            ),
                                    },
                                }}
                            >
                                <ToggleButton value={false} sx={{ gap: 0.75 }}>
                                    <HubIcon fontSize="small" />
                                    {translate('catalog')}
                                </ToggleButton>
                                <ToggleButton value={true} sx={{ gap: 0.75 }}>
                                    <CodeIcon fontSize="small" />
                                    {translate('advancedMode')}
                                </ToggleButton>
                            </ToggleButtonGroup>
                        </Stack>
                    </FormSection>

                    <FormSection
                        title={translate('enrichment_sent_data')}
                        icon={<TableRowsIcon />}
                    >
                        {isAdvancedMode ? (
                            <Typography
                                sx={{
                                    p: 1.5,
                                    border: '1px dashed',
                                    borderColor: 'divider',
                                    borderRadius: 1.5,
                                    textAlign: 'center',
                                    fontSize: 12,
                                    color: 'text.secondary',
                                }}
                            >
                                <CodeIcon
                                    sx={{
                                        fontSize: 16,
                                        verticalAlign: -3,
                                        mr: 0.5,
                                    }}
                                />
                                {translate('enrichment_sent_data_advanced')}
                            </Typography>
                        ) : (
                            <>
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: '1fr',
                                            sm: '2fr 1fr',
                                        },
                                        gap: 1.5,
                                    }}
                                >
                                    <ColumnField
                                        name="sourceColumn"
                                        label={translate('sourceColumn')}
                                        options={datasetFields}
                                        required
                                        disabled={!selectedDataSource}
                                        onChange={() =>
                                            // another column has other sub-paths
                                            setValue('subPath', '', {
                                                shouldDirty: true,
                                            })
                                        }
                                    />
                                    <ColumnField
                                        name="subPath"
                                        label={translate('subPath')}
                                        options={subPathOptions}
                                        disabled={!selectedColumn}
                                    />
                                </Box>
                                <Hint>
                                    {translate('enrichment_sent_data_hint')}
                                </Hint>
                            </>
                        )}
                    </FormSection>

                    <FormSection
                        title={translate('web_service')}
                        icon={<HubIcon />}
                    >
                        {isAdvancedMode ? (
                            <>
                                {/* light, in a field border, as the other fields */}
                                <Box
                                    sx={{
                                        border: 1,
                                        borderColor: 'divider',
                                        borderRadius: 1.5,
                                        overflow: 'hidden',
                                        '& .ace_gutter': {
                                            backgroundColor:
                                                'background.default',
                                        },
                                    }}
                                >
                                    <FormSourceCodeField
                                        name="rule"
                                        label={translate('expand_rules')}
                                        width="100%"
                                        height="260px"
                                        theme="textmate"
                                    />
                                </Box>
                                <Hint>{translate('enrichment_rule_hint')}</Hint>
                            </>
                        ) : (
                            <>
                                <ServiceCard
                                    url={formValues?.webServiceUrl}
                                    onBrowse={() => setOpenCatalog(true)}
                                />
                                <TextField
                                    name="webServiceUrl"
                                    label={translate('webServiceUrl')}
                                    required
                                    fullWidth
                                />
                                <EnrichmentCatalogConnected
                                    isOpen={openCatalog}
                                    handleClose={() => setOpenCatalog(false)}
                                />
                            </>
                        )}
                    </FormSection>
                </FormSections>
            </FormPage>
        </FormProvider>
    );
};

const mapStateToProps = (
    state: State,
    {
        match,
    }: {
        match: { params: { enrichmentId: string } };
    },
): Pick<EnrichmentFormProps, 'initialValues'> & { isLoading: boolean } => {
    const enrichment = fromEnrichments
        .enrichments(state)
        .find((enrichment) => enrichment._id === match.params.enrichmentId);
    return {
        // useForm reads its defaultValues on mount only: wait for the edited enrichment
        isLoading:
            !!match.params.enrichmentId &&
            !enrichment &&
            fromEnrichments.isLoadEnrichmentsPending(state),
        initialValues: {
            dataSource: 'dataset',
            ...enrichment,
        },
    };
};
const mapDispatchToProps = {
    onLaunchEnrichment: launchEnrichment,
    onLoadEnrichments: loadEnrichments,
    onRetryEnrichment: retryEnrichment,
};

const EnrichmentFormLoader = ({
    isLoading,
    ...props
}: EnrichmentFormProps & { isLoading: boolean }) =>
    isLoading ? <LinearProgress /> : <EnrichmentForm {...props} />;

export default compose<
    EnrichmentFormProps & { isLoading: boolean },
    Record<string, never>
>(
    withRouter,
    connect(mapStateToProps, mapDispatchToProps),
)(EnrichmentFormLoader);
