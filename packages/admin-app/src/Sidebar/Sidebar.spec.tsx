import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TaskStatus } from '@lodex/common';
import { render, userEvent } from '../test-utils';
import { SidebarNavigation } from './Sidebar';

let mockPrecomputations: { id: string; name: string; status: string }[] = [];
let mockPrecomputationsError: Error | null = null;
jest.mock('../data/useFetchPrecomputations', () => ({
    useFetchPrecomputations: () => ({
        isPrecomputationsLoading: false,
        precomputations: mockPrecomputations,
        precomputationsError: mockPrecomputationsError,
    }),
}));

const renderAt = (path: string, initialState = {}) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <SidebarNavigation />
        </MemoryRouter>,
        { initialState },
    );

const links = () => screen.getAllByRole('link').map((link) => link.textContent);

describe('SidebarNavigation', () => {
    beforeEach(() => {
        mockPrecomputations = [];
        mockPrecomputationsError = null;
    });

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

    describe('subresources', () => {
        const withSubresources = (subresources: object[]) => ({
            subresource: {
                error: null,
                initialized: true,
                loading: false,
                subresources,
            },
        });

        it('lists the subresources under their entry, by name', () => {
            renderAt(
                '/display/document/main',
                withSubresources([
                    { _id: 'z1', name: 'Zeta', path: 'z', identifier: null },
                    { _id: 'a1', name: 'Alpha', path: 'a', identifier: null },
                ]),
            );

            expect(links().slice(3)).toEqual([
                'home',
                'main_resource',
                'subresources',
                'Alpha',
                'Zeta',
                'graph_pages',
                'search_page',
            ]);
            expect(screen.getByRole('link', { name: 'Alpha' })).toHaveAttribute(
                'href',
                '/display/document/subresource/a1',
            );
        });

        it('marks the subresource active on its field pages', () => {
            renderAt(
                '/display/document/subresource/a1/edit/new',
                withSubresources([
                    { _id: 'a1', name: 'Alpha', path: 'a', identifier: null },
                ]),
            );

            expect(
                screen.getByRole('link', { current: 'page' }),
            ).toHaveTextContent('Alpha');
        });

        it('opens the creation dialog from the plus', async () => {
            renderAt('/display/document/main', withSubresources([]));
            await userEvent.click(
                screen.getAllByRole('button', { name: 'new_subresource' })[0],
            );

            expect(
                screen.getByRole('dialog', { name: 'new_subresource' }),
            ).toBeInTheDocument();
        });

        it('offers New subresource when there is none', () => {
            renderAt('/display/document/main', withSubresources([]));

            expect(
                screen.getAllByRole('button', { name: 'new_subresource' }),
            ).toHaveLength(2);
        });
    });

    describe('precomputed data', () => {
        const toggle = () =>
            screen.getByRole('button', { name: /precomputed_data/ });

        it('lists the finished precomputations once opened', async () => {
            mockPrecomputations = [
                { id: 'pc1', name: 'Done', status: TaskStatus.FINISHED },
                { id: 'pc2', name: 'Running', status: TaskStatus.IN_PROGRESS },
            ];
            renderAt('/data/existing/dataset');

            expect(toggle()).toHaveAttribute('aria-expanded', 'false');
            expect(toggle()).toHaveTextContent('1');
            await userEvent.click(toggle());

            expect(screen.getByRole('link', { name: 'Done' })).toHaveAttribute(
                'href',
                '/data/existing/precomputation?precomputation=pc1',
            );
            expect(screen.queryByText('Running')).toBeNull();
        });

        it('is open on the precomputation shown, the dataset not marked', () => {
            mockPrecomputations = [
                { id: 'pc1', name: 'Done', status: TaskStatus.FINISHED },
            ];
            renderAt('/data/existing/precomputation?precomputation=pc1');

            expect(toggle()).toHaveAttribute('aria-expanded', 'true');
            expect(
                screen.getByRole('link', { current: 'page' }),
            ).toHaveTextContent('Done');
        });

        it('tells when no precomputation is finished', async () => {
            mockPrecomputations = [{ id: 'pc1', name: 'Not run', status: '' }];
            renderAt('/data/existing/dataset');
            await userEvent.click(toggle());

            expect(
                screen.getByText('no_finished_precomputation'),
            ).toBeInTheDocument();
        });

        it('tells when the precomputations failed to load', async () => {
            mockPrecomputationsError = new Error('Network error');
            renderAt('/data/existing/dataset');
            await userEvent.click(toggle());

            expect(
                screen.getByText('precomputations_load_error'),
            ).toBeInTheDocument();
            expect(screen.queryByText('no_finished_precomputation')).toBeNull();
        });
    });
});
