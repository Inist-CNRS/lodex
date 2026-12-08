import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';

import { getStore, Wrapper } from '../test-utils';
import { ClearDialogComponent } from './ClearDialog';
import { extractTenantFromUrl } from '@lodex/common';

jest.mock('../api/field', () => ({}));

const themes = [
    {
        value: 'default',
        name: { en: 'default', fr: 'default' },
        description: { en: '', fr: '' },
        defaultVariables: { siteTitle: '', summary: '' },
    },
];

const renderDialog = ({
    hasModel = false,
    hasLoadedDataset = false,
    isDumpLoading = false,
    config = { theme: 'default', front: { theme: {} } },
    clearError,
    exportFields = () => {},
    dumpDataset = () => {},
    clearDataset = () => {},
}: {
    hasModel?: boolean;
    hasLoadedDataset?: boolean;
    isDumpLoading?: boolean;
    config?: object;
    clearError?: string;
    exportFields?: () => void;
    dumpDataset?: (fields: string[]) => void;
    clearDataset?: () => void;
} = {}) => {
    const client = new QueryClient();
    client.setQueryData(['get-config-tenant'], config);
    client.setQueryData(['get-available-themes'], themes);
    const noop = () => {};
    render(
        <Wrapper store={getStore()} client={client}>
            <ClearDialogComponent
                type="dataset"
                succeeded={false}
                isLoading={false}
                hasFailed={!!clearError}
                clearError={clearError}
                hasPublishedDataset={false}
                hasModel={hasModel}
                hasLoadedDataset={hasLoadedDataset}
                isDumpLoading={isDumpLoading}
                onClose={noop}
                clearDataset={clearDataset}
                clearPublished={noop}
                loadField={noop}
                loadPublication={noop}
                loadSubResources={noop}
                exportFields={exportFields}
                dumpDataset={dumpDataset}
            />
        </Wrapper>,
    );
};

describe('ClearDialog (dataset)', () => {
    // e.g. a job that does not stop: a retry later may work
    it('explains why the clear failed', () => {
        renderDialog({ clearError: 'jobs_still_running' });
        expect(screen.getByText('jobs_still_running')).toBeInTheDocument();
    });

    it('hides the export prompt when there is nothing to keep', () => {
        renderDialog();
        expect(screen.queryByText(/listen_up_dataset_export/)).toBeNull();
        expect(screen.queryByText('export_dataset_link')).toBeNull();
        expect(screen.queryByText('export_model_and_theme_link')).toBeNull();
    });

    it('offers the model and theme export when the theme is customized', () => {
        const exportFields = jest.fn();
        renderDialog({
            config: {
                theme: 'default',
                front: { theme: { customCss: 'body {}' } },
            },
            exportFields,
        });
        expect(screen.getByText(/listen_up_dataset_export/)).toBeTruthy();
        expect(screen.queryByText('export_dataset_link')).toBeNull();
        fireEvent.click(screen.getByText('export_model_and_theme_link'));
        expect(exportFields).toHaveBeenCalled();
    });

    it('offers the model and theme export when the model has fields', () => {
        renderDialog({ hasModel: true });
        expect(screen.getByText('export_model_and_theme_link')).toBeTruthy();
    });

    it('offers the whole dataset export when a dataset is loaded', () => {
        const dumpDataset = jest.fn();
        renderDialog({ hasLoadedDataset: true, dumpDataset });
        expect(screen.queryByText('export_model_and_theme_link')).toBeNull();
        fireEvent.click(screen.getByText('export_dataset_link'));
        expect(dumpDataset).toHaveBeenCalledWith([]);
    });

    const typeInstanceNameAndPressEnter = () => {
        const input = screen.getByPlaceholderText('instance_name');
        fireEvent.change(input, {
            target: { value: extractTenantFromUrl(window.location.href) },
        });
        fireEvent.keyPress(input, { key: 'Enter', charCode: 13 });
    };

    it('confirms with the instance name', () => {
        const clearDataset = jest.fn();
        renderDialog({ hasLoadedDataset: true, clearDataset });
        typeInstanceNameAndPressEnter();
        expect(clearDataset).toHaveBeenCalled();
    });

    // the clear would cut the download short
    it('cannot confirm while the dataset download runs', () => {
        const clearDataset = jest.fn();
        renderDialog({
            hasLoadedDataset: true,
            isDumpLoading: true,
            clearDataset,
        });
        typeInstanceNameAndPressEnter();
        expect(clearDataset).not.toHaveBeenCalled();
        expect(screen.getByText('confirm').closest('button')).toBeDisabled();
        expect(
            screen.getByText('export_dataset_link_loading').closest('button'),
        ).toBeDisabled();
    });
});
