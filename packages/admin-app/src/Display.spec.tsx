import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';

import { Display } from './Display';

jest.mock('./withInitialData', () => (component: unknown) => component);
jest.mock('./fields/FieldsEdit', () => ({
    FieldsEdit: ({ filter }: { filter: string }) => <p>fields of {filter}</p>,
}));
// eslint-disable-next-line react/display-name
jest.mock('./fields/wizard', () => () => <p>field form</p>);
jest.mock('./subresource/SubresourceIndex', () => ({
    SubresourceIndex: () => <p>subresources</p>,
}));
jest.mock('./subresource/EditSubresource', () => ({
    EditSubresource: () => <p>one subresource</p>,
}));
// eslint-disable-next-line react/display-name
jest.mock('./Search/SearchForm', () => () => <p>search and facets</p>);

const renderAt = (url: string) =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <Route path="/display">
                <Display />
            </Route>
            <Route
                path="*"
                render={({ location }) => <span>at {location.pathname}</span>}
            />
        </MemoryRouter>,
    );

describe('Display routes', () => {
    it.each([
        ['/display/dataset', 'fields of dataset'],
        ['/display/document/main', 'fields of document'],
        ['/display/document/subresource', 'subresources'],
        ['/display/document/subresource/s1', 'one subresource'],
        ['/display/graphic', 'fields of graphic'],
        ['/display/search', 'search and facets'],
    ])('shows %s', (url, page) => {
        renderAt(url);
        expect(screen.getByText(page)).toBeInTheDocument();
    });

    it('redirects /display to the home page', () => {
        renderAt('/display');
        expect(screen.getByText('at /display/dataset')).toBeInTheDocument();
    });

    it('redirects an unknown page of the resources to the main one', () => {
        renderAt('/display/document/unknown');
        expect(
            screen.getByText('at /display/document/main'),
        ).toBeInTheDocument();
    });
});
