import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { render } from '../test-utils';
import { SidebarNavigation } from './Sidebar';

const renderAt = (path: string, initialState = {}) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <SidebarNavigation />
        </MemoryRouter>,
        { initialState },
    );

const links = () => screen.getAllByRole('link').map((link) => link.textContent);

describe('SidebarNavigation', () => {
    it('shows the sections, then the pages of the data section', () => {
        renderAt('/data/enrichment');

        expect(links()).toEqual([
            'data',
            'page_layout',
            'annotations',
            'dataset',
            'enrichment',
            'precomputed',
        ]);
        expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(
            'enrichment',
        );
    });

    it('shows the hidden resources once published', () => {
        renderAt('/data/existing', { publication: { published: true } });
        expect(
            screen.getByRole('link', { name: 'hidden_resources' }),
        ).toHaveAttribute('href', '/data/removed');
    });

    it('shows the pages of the layout section', () => {
        renderAt('/display/document/main');

        expect(links().slice(3)).toEqual([
            'home',
            'main_resource',
            'subresources',
            'graph_pages',
            'search_page',
        ]);
        expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent(
            'main_resource',
        );
    });

    it('marks the section when it has no pages', () => {
        renderAt('/annotations/42');

        expect(links()).toHaveLength(3);
        const current = screen.getByRole('link', { current: 'page' });
        expect(current).toHaveTextContent('annotations');
        expect(within(current).queryByText('data')).toBeNull();
    });
});
