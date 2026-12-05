import { screen } from '@testing-library/react';
import { DeleteFilteredButton } from './DeleteFilteredButton.tsx';
import { render, userEvent } from '../test-utils.tsx';

const grid = {
    filterModel: {
        items: [
            {
                columnField: 'resourceUri',
                operatorValue: 'contains',
                value: '/graph',
            },
        ],
    } as { items: object[] },
};

jest.mock('@mui/x-data-grid', () => ({
    gridFilterModelSelector: 'filterModel',
    useGridApiContext: () => ({ current: { setFilterModel: jest.fn() } }),
    useGridSelector: (_: unknown, selector: 'filterModel') => grid[selector],
}));

jest.mock('./hooks/useDeleteFilteredAnnotation', () => ({
    useDeleteFilteredAnnotation: () => ({
        mutateAsync: jest.fn(),
        isLoading: false,
    }),
}));

const openDialog = async () => {
    const view = render(<DeleteFilteredButton rowCount={2} />);
    await userEvent.click(
        screen.getByRole('button', {
            name: 'annotation_delete_filtered_button_label',
        }),
    );
    return view;
};

describe('DeleteFilteredButton', () => {
    it('offers to delete the rows matching the filter', () => {
        render(<DeleteFilteredButton rowCount={1} />);

        expect(
            screen.getByRole('button', {
                name: 'annotation_delete_filtered_button_label',
            }),
        ).toBeInTheDocument();
    });

    it('is hidden when no row matches the filter', () => {
        render(<DeleteFilteredButton rowCount={0} />);

        expect(
            screen.queryByRole('button', {
                name: 'annotation_delete_filtered_button_label',
            }),
        ).toBeNull();
    });

    it('keeps its confirmation open when the grid gives the same filter again', async () => {
        const { rerender } = await openDialog();

        // closing the filter panel gives a new model with the same filter
        grid.filterModel = { items: [{ ...grid.filterModel.items[0] }] };
        rerender(<DeleteFilteredButton rowCount={2} />);

        expect(
            screen.getByText('annotation_delete_filtered_modal_title'),
        ).toBeVisible();
    });

    it('closes its confirmation when the filter changes', async () => {
        const { rerender } = await openDialog();

        grid.filterModel = {
            items: [
                {
                    columnField: 'resourceUri',
                    operatorValue: 'contains',
                    value: '/home',
                },
            ],
        };
        rerender(<DeleteFilteredButton rowCount={2} />);

        expect(
            screen.queryByText('annotation_delete_filtered_modal_title'),
        ).not.toBeVisible();
    });
});
