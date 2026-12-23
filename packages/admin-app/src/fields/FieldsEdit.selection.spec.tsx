import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SCOPE_DATASET, SCOPE_DOCUMENT, SCOPE_GRAPHIC } from '@lodex/common';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { FieldsEditComponent } from './FieldsEdit';

jest.mock('./FieldGrid', () => ({
    FieldGrid: ({
        selectedFields,
        toggleSelectedField,
    }: {
        selectedFields: string[];
        toggleSelectedField: (name: string) => void;
    }) => (
        <>
            <button onClick={() => toggleSelectedField('field')}>
                Select field
            </button>
            <output>{selectedFields.join(',')}</output>
        </>
    ),
}));
jest.mock('./FieldVisibilityButtons', () => ({
    FieldVisibilityButtons: () => null,
}));
jest.mock('./DeleteFieldsButton', () => ({ DeleteFieldsButton: () => null }));
jest.mock('./AddFieldButton', () => ({ AddFieldButton: () => null }));
jest.mock('./FieldAddDropdownButton', () => () => null);
jest.mock('./DatasetOverviewSelect', () => () => null);
jest.mock('./SubresourceOverviewSelect', () => () => null);
jest.mock('./AddFromColumnDialog', () => () => null);
jest.mock('../Statistics', () => () => null);
jest.mock('../preview/publication/PublicationPreview', () => () => null);

const page = (filter: string, subresourceId?: string) => (
    <TestI18N>
        <FieldsEditComponent
            showAddFromColumn={false}
            hideAddColumns={() => {}}
            filter={filter}
            subresourceId={subresourceId}
        />
    </TestI18N>
);

describe('FieldsEdit selection', () => {
    it('clears the selection when navigating between pages and back', async () => {
        const { rerender } = render(page(SCOPE_DATASET));
        await userEvent.click(
            screen.getByRole('button', { name: 'Select field' }),
        );
        expect(screen.getByRole('status')).toHaveTextContent('field');

        rerender(page(SCOPE_GRAPHIC));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();

        rerender(page(SCOPE_DATASET));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('clears the selection when navigating between subresources', async () => {
        const { rerender } = render(page(SCOPE_DOCUMENT, 'one'));
        await userEvent.click(
            screen.getByRole('button', { name: 'Select field' }),
        );

        rerender(page(SCOPE_DOCUMENT, 'two'));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('preserves the selection when the same page rerenders', async () => {
        const { rerender } = render(page(SCOPE_DATASET));
        await userEvent.click(
            screen.getByRole('button', { name: 'Select field' }),
        );

        rerender(page(SCOPE_DATASET));
        expect(screen.getByRole('status')).toHaveTextContent('field');
    });

    it('clears the selection with the deselect all button', async () => {
        render(page(SCOPE_DATASET));
        expect(
            screen.queryByRole('button', { name: 'deselect_all_fields' }),
        ).not.toBeInTheDocument();
        await userEvent.click(
            screen.getByRole('button', { name: 'Select field' }),
        );

        await userEvent.click(
            screen.getByRole('button', { name: 'deselect_all_fields' }),
        );
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(
            screen.queryByRole('button', { name: 'deselect_all_fields' }),
        ).not.toBeInTheDocument();
    });
});
