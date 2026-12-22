import React, { useEffect } from 'react';
import { connect } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import {
    Dialog,
    TextField,
    DialogContent,
    DialogActions,
    DialogTitle,
    Link,
} from '@mui/material';

import ButtonWithStatus from '@lodex/frontend-common/components/ButtonWithStatus';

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
import CancelButton from '@lodex/frontend-common/components/CancelButton';
import { PAGES_KEY } from '../pages/usePages';
import { loadSubresources } from '../subresource';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { exportFields as exportFieldsAction } from '@lodex/frontend-common/export-fields';
import { useGetConfigTenant } from '../configTenant/useGetConfigTenant';
import { useGetAvailableThemes } from '../configTenant/useGetAvailableThemes';
import { isThemeCustomized } from '../configTenant/isThemeCustomized';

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
            queryClient.invalidateQueries({ queryKey: PAGES_KEY });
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

    // @ts-expect-error TS7006
    const handleClear = (type) =>
        (type === 'dataset' && handleClearDataset) ||
        (type === 'published' && handleClearPublished) ||
        (type === 'model' && handleClearModel);

    // @ts-expect-error TS7006
    const handleKeyPress = (e, type) => {
        // the clear would cut the dataset download short
        if (e.key !== 'Enter' || !validName || isDumpLoading) {
            return null;
        }

        switch (type) {
            case 'dataset':
                return handleClearDataset();
            case 'published':
                return handleClearPublished();
            default:
                return null;
        }
    };
    const actions = [
        <CancelButton key="cancel" className="btn-cancel" onClick={onClose}>
            {translate('cancel')}
        </CancelButton>,
        <ButtonWithStatus
            raised
            key="submit"
            className="btn-save"
            // @ts-expect-error TS2322
            onClick={handleClear(type)}
            color="primary"
            error={hasFailed}
            disabled={!validName || isDumpLoading}
            loading={isLoading}
            success={undefined}
            progress={undefined}
            target={undefined}
        >
            {translate('confirm')}
        </ButtonWithStatus>,
    ];

    return (
        <Dialog open onClose={onClose}>
            <DialogTitle>
                {TRANSLATION_KEY.get(type)
                    ? translate(TRANSLATION_KEY.get(type)!)
                    : ''}
            </DialogTitle>
            <DialogContent>
                {isDatasetClear ? (
                    <>
                        <b>{translate('listen_up_dataset')}</b>
                        <p>
                            {translate('listen_up_dataset_details')}
                            {showExport &&
                                ` ${translate('listen_up_dataset_export')}`}
                        </p>
                        {showExport && (
                            <p>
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
                                        {translate(
                                            'export_model_and_theme_link',
                                        )}
                                    </Link>
                                )}
                                .
                            </p>
                        )}
                    </>
                ) : (
                    <b>
                        {type === 'model'
                            ? translate('listen_up_model')
                            : translate('listen_up')}
                    </b>
                )}
                <br />
                <br />
                <div>
                    {translate('enter_name')} :<b> {instanceName}</b>
                    <TextField
                        name="field-name-instance"
                        placeholder={translate('instance_name')}
                        fullWidth
                        onChange={handleChangeField}
                        onKeyPress={(e) => handleKeyPress(e, type)}
                        // @ts-expect-error TS2322
                        error={hasFailed && translate('error')}
                        helperText={
                            hasFailed && clearError
                                ? translate(clearError)
                                : undefined
                        }
                        variant="standard"
                    />
                </div>
            </DialogContent>
            <DialogActions>{actions}</DialogActions>
        </Dialog>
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
