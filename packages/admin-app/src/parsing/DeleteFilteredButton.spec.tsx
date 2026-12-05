import { screen } from '@testing-library/react';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext.tsx';
import { DeleteFilteredButton } from './DeleteFilteredButton.tsx';
import { render } from '../test-utils.tsx';

jest.mock('@mui/x-data-grid', () => ({
    useGridApiContext: () => ({ current: { setFilterModel: jest.fn() } }),
}));

const renderButton = (rowCount: number) =>
    render(
        <TestI18N>
            <DeleteFilteredButton
                filter={{ columnField: 'title', value: 'none' }}
                rowCount={rowCount}
                reloadDataset={jest.fn()}
            />
        </TestI18N>,
    );

describe('DeleteFilteredButton', () => {
    it('offers to delete the rows matching the filter', () => {
        renderButton(2);
        expect(
            screen.getByRole('button', {
                name: 'parsing_delete_filtered_button_label',
            }),
        ).toBeInTheDocument();
    });

    it('is hidden when no row matches the filter', () => {
        renderButton(0);
        expect(
            screen.queryByRole('button', {
                name: 'parsing_delete_filtered_button_label',
            }),
        ).toBeNull();
    });
});
