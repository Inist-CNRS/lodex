import React, { useEffect, useId } from 'react';
import { connect } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
    Alert,
    Box,
    CircularProgress,
    Link,
    TextField,
    Typography,
} from '@mui/material';

import {
    clearDataset as clearDatasetAction,
    clearPublished as clearPublishedAction,
} from '../clear';
import { forgetSiteReadyNotice } from '../siteGeneration/SiteReadyAlert';
import { dumpDataset as dumpDatasetAction } from '../dump';

import {
    fromClear,
    fromDump,
    fromEnrichments,
    fromParsing,
    fromPrecomputed,
    fromPublication,
    fromSubresources,
} from '../selectors';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import fieldApi from '../api/field';
import { toast, extractTenantFromUrl } from '@lodex/common';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { loadPublication } from '../publication';
import { loadSubresources } from '../subresource';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { exportFields as exportFieldsAction } from '@lodex/frontend-common/export-fields';
import { useGetConfigTenant } from '../configTenant/useGetConfigTenant';
import { useGetAvailableThemes } from '../configTenant/useGetAvailableThemes';
import { isThemeCustomized } from '../configTenant/isThemeCustomized';
import { FormDialog } from '../ui';

const TRANSLATION_KEY = new Map([
    ['dataset', 'clear_dataset'],
    ['published', 'clear_publish'],
    ['model', 'clear_model'],
]);

const exportLinkSx = { fontSize: 'inherit', verticalAlign: 'baseline' };

interface ClearDialogComponentProps {
    type: string;
    succeeded: boolean;
    onClose(...args: unknown[]): unknown;
    clearDataset(...args: unknown[]): unknown;
    clearPublished(...args: unknown[]): unknown;
    reloadParsing?(...args: unknown[]): unknown;
    isLoading: boolean;
    hasFailed: boolean;
    clearError?: string;
    loadField(...args: unknown[]): unknown;
    loadPublication(...args: unknown[]): unknown;
    hasPublishedDataset: boolean;
    hasModel: boolean;
    hasLoadedDataset: boolean;
    isDumpLoading: boolean;
    loadSubResources(...args: unknown[]): unknown;
    exportFields(): unknown;
    dumpDataset(fields: string[]): unknown;
}

export const ClearDialogComponent = (props: ClearDialogComponentProps) => {
    const { translate } = useTranslate();
    const queryClient = useQueryClient();
    const [validName, setValidName] = React.useState(false);
    const nameId = useId();
    const {
        type,
        onClose,
        isLoading,
        hasFailed,
        clearError,
        succeeded,
        loadField,
        loadSubResources,
        hasPublishedDataset,
        hasModel,
        hasLoadedDataset,
        isDumpLoading,
        exportFields,
        dumpDataset,
    } = props;

    const instanceName = extractTenantFromUrl(window.location.href);

    const isDatasetClear = type === 'dataset';
    const { data: configTenant } = useGetConfigTenant({
        enabled: isDatasetClear,
    });
    const { data: availableThemes } = useGetAvailableThemes({
        enabled: isDatasetClear,
    });
    // the model export also saves the theme
    const canExportModel =
        hasModel || isThemeCustomized(configTenant, availableThemes);
    const showExport = hasLoadedDataset || canExportModel;

    useEffect(() => {
        if (succeeded) {
            forgetSiteReadyNotice();
            if (type === 'dataset') {
                window.location.replace(
                    window.location.origin + '/admin#/data/existing',
                );
            }
            window.location.reload();
        }
    }, [succeeded, type]);

    // @ts-expect-error TS7006
    const handleChangeField = (e) => {
        setValidName(e.target.value === instanceName);
    };

    const handleClearDataset = () => {
        props.clearDataset();
    };

    const handleClearPublished = () => {
        props.clearPublished();
    };

    const handleClearModel = async () => {
        const result = await fieldApi.clearModel();
        if (result.message) {
            // the model clear also resets the theme: back to loading, so an
            // open settings form starts over from the reset config
            queryClient.resetQueries({ queryKey: ['get-config-tenant'] });
            if (hasPublishedDataset) {
                props.clearPublished();
                props.loadPublication();
                loadSubResources();
            } else {
                loadField();
                loadSubResources();
                toast(translate('model_cleared'), {
                    type: 'success',
                });
                onClose();
            }
        } else {
            toast(translate('model_not_cleared'), {
                type: 'error',
            });
        }
    };

    const handleClear =
        (type === 'dataset' && handleClearDataset) ||
        (type === 'published' && handleClearPublished) ||
        handleClearModel;
    // the clear would cut the dataset download short
    const canClear = validName && !isLoading && !isDumpLoading;
    const title = TRANSLATION_KEY.get(type)
        ? translate(TRANSLATION_KEY.get(type)!)
        : '';

    return (
        <FormDialog
            open
            onClose={onClose}
            maxWidth="sm"
            icon={<WarningAmberIcon color="error" />}
            title={title}
            confirmLabel={title}
            isConfirmDisabled={!canClear}
            onConfirm={handleClear}
            confirmProps={{
                color: 'error',
                className: 'btn-save',
                startIcon: isLoading ? (
                    <CircularProgress size={16} color="inherit" />
                ) : undefined,
            }}
            cancelProps={{ className: 'btn-cancel' }}
        >
            <Alert severity="error" icon={false}>
                {isDatasetClear ? (
                    <>
                        <Typography fontWeight={600} fontSize="inherit">
                            {translate('listen_up_dataset')}
                        </Typography>
                        {translate('listen_up_dataset_details')}
                    </>
                ) : (
                    translate(
                        type === 'model' ? 'listen_up_model' : 'listen_up',
                    )
                )}
            </Alert>
            {isDatasetClear && showExport && (
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1.5,
                        p: 1.5,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 2,
                    }}
                >
                    <Typography fontSize={14}>
                        {translate('listen_up_dataset_export')}{' '}
                        {translate('export')}{' '}
                        {hasLoadedDataset && (
                            <Link
                                component="button"
                                type="button"
                                // no fields: the whole dataset
                                onClick={() => dumpDataset([])}
                                disabled={isDumpLoading}
                                sx={exportLinkSx}
                            >
                                {translate(
                                    isDumpLoading
                                        ? 'export_dataset_link_loading'
                                        : 'export_dataset_link',
                                )}
                            </Link>
                        )}
                        {hasLoadedDataset && canExportModel && ', '}
                        {canExportModel && (
                            <Link
                                component="button"
                                type="button"
                                onClick={() => exportFields()}
                                sx={exportLinkSx}
                            >
                                {translate('export_model_and_theme_link')}
                            </Link>
                        )}
                        .
                    </Typography>
                </Box>
            )}
            <Box display="flex" flexDirection="column" gap={0.75}>
                <Typography
                    component="label"
                    htmlFor={nameId}
                    fontSize={14}
                    color="text.secondary"
                >
                    {translate('enter_name')} :{' '}
                    <Box component="b" sx={{ color: 'text.primary' }}>
                        {instanceName}
                    </Box>
                </Typography>
                <TextField
                    id={nameId}
                    name="field-name-instance"
                    placeholder={translate('instance_name')}
                    size="small"
                    fullWidth
                    autoComplete="off"
                    onChange={handleChangeField}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && canClear) {
                            handleClear();
                        }
                    }}
                    error={hasFailed}
                    helperText={
                        hasFailed ? translate(clearError || 'error') : undefined
                    }
                />
            </Box>
        </FormDialog>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    succeeded: fromClear.hasClearSucceeded(state),
    hasFailed: fromClear.hasClearFailed(state),
    clearError: fromClear.getClearError(state),
    isLoading: fromClear.getIsLoading(state),
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
    hasLoadedDataset: fromParsing.hasUploadedFile(state),
    isDumpLoading: fromDump.isDumpLoading(state),
    // what the model export saves; a new model only holds the uri field
    hasModel:
        fromFields.getFields(state).some((f) => f.name !== 'uri') ||
        fromEnrichments.enrichments(state).length > 0 ||
        fromPrecomputed.precomputed(state).length > 0 ||
        fromSubresources.getSubresources(state).length > 0,
});

const mapDispatchToProps = {
    clearDataset: clearDatasetAction,
    clearPublished: clearPublishedAction,
    loadField: loadField,
    loadPublication: loadPublication,
    loadSubResources: loadSubresources,
    exportFields: exportFieldsAction,
    dumpDataset: dumpDatasetAction,
};

export default connect(
    mapStateToProps,
    mapDispatchToProps,
)(ClearDialogComponent);
