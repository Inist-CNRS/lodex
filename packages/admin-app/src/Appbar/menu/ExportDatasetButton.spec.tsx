import { MenuItem, MenuList } from '@mui/material';
import { screen, waitFor } from '@testing-library/react';
import datasetApi from '../../api/dataset.ts';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext.tsx';
import {
    ExportDatasetButtonComponent,
    ExportDatasetButtonWithFetch,
} from './ExportDatasetButton.tsx';
import { render, userEvent } from '../../test-utils.tsx';

jest.mock('../../api/dataset.ts', () => ({
    getDatasetColumns: jest.fn(),
}));

const exportButton = (count: number) =>
    screen.getByRole('button', {
        name: `export_selected_columns+{"smart_count":${count}}`,
    });

const renderOpenDialog = async () => {
    const dumpDataset = jest.fn();
    const onDone = jest.fn();
    render(
        <TestI18N>
            <ExportDatasetButtonComponent
                choices={['field1', 'field2', 'field3']}
                dumpDataset={dumpDataset}
                onDone={onDone}
            />
        </TestI18N>,
    );
    await userEvent.click(screen.getByText('export_raw_dataset'));
    return { dumpDataset, onDone };
};

describe('ExportDatasetButton', () => {
    it('exports every column by default', async () => {
        const { dumpDataset, onDone } = await renderOpenDialog();

        expect(
            screen.getByText('what_data_do_you_want_to_export'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'export_columns_selected+{"smart_count":3,"total":3}',
            ),
        ).toBeInTheDocument();
        ['field1', 'field2', 'field3'].forEach((field) =>
            expect(screen.getByRole('checkbox', { name: field })).toBeChecked(),
        );

        await userEvent.click(exportButton(3));

        expect(dumpDataset).toHaveBeenCalledWith([
            'field1',
            'field2',
            'field3',
        ]);
        expect(onDone).toHaveBeenCalled();
    });

    it('exports only the checked columns, in their order', async () => {
        const { dumpDataset } = await renderOpenDialog();

        await userEvent.click(screen.getByRole('checkbox', { name: 'field1' }));
        await userEvent.click(screen.getByRole('checkbox', { name: 'field3' }));
        await userEvent.click(screen.getByRole('checkbox', { name: 'field1' }));
        await userEvent.click(exportButton(2));

        expect(dumpDataset).toHaveBeenCalledWith(['field1', 'field2']);
    });

    it('cannot export once every column is cleared', async () => {
        const { dumpDataset } = await renderOpenDialog();

        await userEvent.click(screen.getByText('clear_all'));
        expect(exportButton(0)).toBeDisabled();

        await userEvent.click(screen.getByRole('checkbox', { name: 'field2' }));
        await userEvent.click(exportButton(1));

        expect(dumpDataset).toHaveBeenCalledWith(['field2']);
    });

    it('selects every column again', async () => {
        const { dumpDataset } = await renderOpenDialog();

        await userEvent.click(screen.getByText('clear_all'));
        await userEvent.click(screen.getByText('select_all'));
        await userEvent.click(exportButton(3));

        expect(dumpDataset).toHaveBeenCalledWith([
            'field1',
            'field2',
            'field3',
        ]);
    });

    it('keeps the letters typed in the search inside the menu', async () => {
        render(
            <TestI18N>
                {/* the menu of the app bar, whose items it would jump to */}
                <MenuList>
                    <MenuItem>first item</MenuItem>
                    <ExportDatasetButtonComponent
                        choices={['field1', 'field2']}
                        dumpDataset={jest.fn()}
                        onDone={jest.fn()}
                    />
                </MenuList>
            </TestI18N>,
        );
        await userEvent.click(screen.getByText('export_raw_dataset'));
        const search = screen.getByRole('searchbox', {
            name: 'export_search_column',
        });

        await userEvent.type(search, 'field');

        expect(search).toHaveValue('field');
    });

    it('opens again with every column, the search cleared', async () => {
        await renderOpenDialog();
        await userEvent.type(
            screen.getByRole('searchbox', { name: 'export_search_column' }),
            'LD2',
        );
        await userEvent.click(screen.getByRole('button', { name: 'cancel' }));
        await userEvent.click(screen.getByText('export_raw_dataset'));

        expect(
            screen.getByRole('searchbox', { name: 'export_search_column' }),
        ).toHaveValue('');
        expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    });

    it('filters the columns with the search', async () => {
        await renderOpenDialog();
        const search = screen.getByRole('searchbox', {
            name: 'export_search_column',
        });

        await userEvent.type(search, 'LD2');
        expect(
            screen.getByRole('checkbox', { name: 'field2' }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('checkbox', { name: 'field1' })).toBeNull();

        await userEvent.type(search, 'x');
        expect(screen.getByText('export_no_column')).toBeInTheDocument();
        // the hidden columns stay selected
        expect(exportButton(3)).toBeEnabled();
    });

    describe('ExportDatasetButtonWithFetch', () => {
        it('offers the dataset columns except _id', async () => {
            // @ts-expect-error TS2339
            datasetApi.getDatasetColumns.mockResolvedValue({
                columns: [{ key: '_id' }, { key: 'field1' }, { key: 'field2' }],
            });
            const dumpDataset = jest.fn();
            render(
                <TestI18N>
                    <ExportDatasetButtonWithFetch
                        dumpDataset={dumpDataset}
                        onDone={jest.fn()}
                    />
                </TestI18N>,
            );

            await waitFor(() =>
                expect(
                    screen.getByText('export_raw_dataset'),
                ).toBeInTheDocument(),
            );
            await userEvent.click(screen.getByText('export_raw_dataset'));
            expect(screen.queryByRole('checkbox', { name: '_id' })).toBeNull();
            await userEvent.click(exportButton(2));

            expect(dumpDataset).toHaveBeenCalledWith(['field1', 'field2']);
        });
    });
});
