import { screen } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';

import { render } from '../test-utils';
import { EditSubresource } from './EditSubresource';

jest.mock('../api/field', () => ({}));

const renderPage = (subresource: object) =>
    render(
        <MemoryRouter initialEntries={['/display/document/subresource/s1']}>
            <Route path="/display/:filter/subresource/:subresourceId">
                <EditSubresource />
            </Route>
        </MemoryRouter>,
        {
            initialState: {
                subresource: {
                    error: null,
                    initialized: true,
                    loading: false,
                    subresources: [{ _id: 's1', ...subresource }],
                },
            },
        },
    );

describe('EditSubresource', () => {
    it('shows the column and the identifier of the subresource', () => {
        renderPage({ name: 'Authors', path: 'authors', identifier: 'id' });

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'Authors',
        );
        expect(
            screen.getByText(/subresource_column/).parentElement,
        ).toHaveTextContent('subresource_column authors · subresource_id id');
    });

    it('shows no column label for a subresource without column', () => {
        renderPage({ name: 'Test', path: '', identifier: null });

        expect(screen.queryByText(/subresource_column/)).toBeNull();
    });
});
