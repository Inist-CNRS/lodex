import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';

import { DEFAULT_TENANT } from '@lodex/common';
import { getStore, userEvent, Wrapper } from '../test-utils';
import { ClearDialogComponent } from './ClearDialog';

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
    type = 'dataset',
    isLoading = false,
    exportFields = () => {},
    dumpDataset = () => {},
    clearDataset = jest.fn(),
}: {
    hasModel?: boolean;
    hasLoadedDataset?: boolean;
    isDumpLoading?: boolean;
    config?: object;
    clearError?: string;
    type?: string;
    isLoading?: boolean;
    exportFields?: () => void;
    dumpDataset?: (fields: string[]) => void;
    clearDataset?: () => void;
} = {}) => {
    const client = new QueryClient();
    client.setQueryData(['get-config-tenant'], config);
    client.setQueryData(['get-available-themes'], themes);
    const noop = () => {};
    const clearPublished = jest.fn();
    render(
        <Wrapper store={getStore()} client={client}>
            <ClearDialogComponent
                type={type}
                succeeded={false}
                isLoading={isLoading}
                hasFailed={!!clearError}
                clearError={clearError}
                hasPublishedDataset={false}
                hasModel={hasModel}
                hasLoadedDataset={hasLoadedDataset}
                isDumpLoading={isDumpLoading}
                onClose={noop}
                clearDataset={clearDataset}
                clearPublished={clearPublished}
                loadField={noop}
                loadPublication={noop}
                loadSubResources={noop}
                exportFields={exportFields}
                dumpDataset={dumpDataset}
            />
        </Wrapper>,
    );
    return { clearDataset, clearPublished };
};

const nameInput = () => screen.getByPlaceholderText('instance_name');

describe('ClearDialog', () => {
    it('clears only once the site name is typed', async () => {
        const { clearDataset } = renderDialog();
        const confirm = screen.getByRole('button', { name: 'clear_dataset' });
        expect(confirm).toBeDisabled();

        await userEvent.type(nameInput(), 'other');
        expect(confirm).toBeDisabled();

        await userEvent.clear(nameInput());
        await userEvent.type(nameInput(), DEFAULT_TENANT);
        await userEvent.click(confirm);
        expect(clearDataset).toHaveBeenCalledTimes(1);
    });

    it('clears with Enter once the site name is typed', async () => {
        const { clearPublished } = renderDialog({ type: 'published' });

        await userEvent.type(nameInput(), 'other{Enter}');
        expect(clearPublished).not.toHaveBeenCalled();

        await userEvent.clear(nameInput());
        await userEvent.type(nameInput(), `${DEFAULT_TENANT}{Enter}`);
        expect(clearPublished).toHaveBeenCalledTimes(1);
    });

    it('cannot clear twice while clearing', async () => {
        const { clearDataset } = renderDialog({ isLoading: true });
        await userEvent.type(nameInput(), `${DEFAULT_TENANT}{Enter}`);
        expect(
            screen.getByRole('button', { name: 'clear_dataset' }),
        ).toBeDisabled();
        expect(clearDataset).not.toHaveBeenCalled();
    });

    it('warns about what the model clear resets', () => {
        renderDialog({ type: 'model' });
        expect(screen.getByText('listen_up_model')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'clear_model' }),
        ).toBeInTheDocument();
    });
});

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

    it('confirms with the instance name', async () => {
        const clearDataset = jest.fn();
        renderDialog({ hasLoadedDataset: true, clearDataset });
        await userEvent.type(nameInput(), `${DEFAULT_TENANT}{Enter}`);
        expect(clearDataset).toHaveBeenCalled();
    });

    // the clear would cut the download short
    it('cannot confirm while the dataset download runs', async () => {
        const clearDataset = jest.fn();
        renderDialog({
            hasLoadedDataset: true,
            isDumpLoading: true,
            clearDataset,
        });
        await userEvent.type(nameInput(), `${DEFAULT_TENANT}{Enter}`);
        expect(clearDataset).not.toHaveBeenCalled();
        expect(
            screen.getByRole('button', { name: 'clear_dataset' }),
        ).toBeDisabled();
        expect(
            screen.getByText('export_dataset_link_loading').closest('button'),
        ).toBeDisabled();
    });
});
