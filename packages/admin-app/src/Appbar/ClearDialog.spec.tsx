import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';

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
    config = { theme: 'default', front: { theme: {} } },
    clearError,
    type = 'dataset',
    isLoading = false,
}: {
    hasModel?: boolean;
    config?: object;
    clearError?: string;
    type?: string;
    isLoading?: boolean;
} = {}) => {
    const client = new QueryClient();
    client.setQueryData(['get-config-tenant'], config);
    client.setQueryData(['get-available-themes'], themes);
    const noop = () => {};
    const clearDataset = jest.fn();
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
                onClose={noop}
                clearDataset={clearDataset}
                clearPublished={clearPublished}
                loadField={noop}
                loadPublication={noop}
                loadSubResources={noop}
                exportFields={noop}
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
        expect(screen.queryByText('export_fields')).toBeNull();
        expect(screen.queryByText('listen_up_dataset_export')).toBeNull();
    });

    it('shows the export prompt when the theme is customized', () => {
        renderDialog({
            config: {
                theme: 'default',
                front: { theme: { customCss: 'body {}' } },
            },
        });
        expect(screen.getByText('export_fields')).toBeTruthy();
        expect(screen.getByText('listen_up_dataset_export')).toBeTruthy();
    });

    it('shows the export prompt when the model has fields', () => {
        renderDialog({ hasModel: true });
        expect(screen.getByText('export_fields')).toBeTruthy();
    });
});
