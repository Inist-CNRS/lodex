import { screen } from '@testing-library/react';
import { DeleteFilteredButton } from './DeleteFilteredButton.tsx';
import { render, userEvent } from '../test-utils.tsx';

const grid = {
    rowCount: 2,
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
    gridRowCountSelector: 'rowCount',
    gridFilterModelSelector: 'filterModel',
    useGridApiContext: () => ({ current: { setFilterModel: jest.fn() } }),
    useGridSelector: (_: unknown, selector: 'rowCount' | 'filterModel') =>
        grid[selector],
}));

jest.mock('./hooks/useDeleteFilteredAnnotation', () => ({
    useDeleteFilteredAnnotation: () => ({
        mutateAsync: jest.fn(),
        isLoading: false,
    }),
}));

const openDialog = async () => {
    const view = render(<DeleteFilteredButton />);
    await userEvent.click(
        screen.getByRole('button', {
            name: 'annotation_delete_filtered_button_label',
        }),
    );
    return view;
};

describe('DeleteFilteredButton', () => {
    it('keeps its confirmation open when the grid gives the same filter again', async () => {
        const { rerender } = await openDialog();

        // closing the filter panel gives a new model with the same filter
        grid.filterModel = { items: [{ ...grid.filterModel.items[0] }] };
        rerender(<DeleteFilteredButton />);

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
        rerender(<DeleteFilteredButton />);

        expect(
            screen.queryByText('annotation_delete_filtered_modal_title'),
        ).not.toBeVisible();
    });
});
