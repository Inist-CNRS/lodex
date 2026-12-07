import moment from 'moment';

import { screen } from '@testing-library/react';

import { render, userEvent } from '../test-utils';
import { RemovedResourceListComponent as RemovedResourceList } from './RemovedResourceList';

const columns = [
    { name: 'uri', label: 'Uri' },
    { name: 'col2', label: 'Col 2' },
];
const resources = [
    {
        uri: 'value11',
        col2: 'value12',
        reason: 'reason1',
        removedAt: moment().add(-1, 'd').toISOString(),
    },
    {
        uri: 'value21',
        col2: 'value22',
        reason: 'reason2',
        removedAt: moment().add(-2, 'd').toISOString(),
    },
];

const renderList = (props = {}) =>
    render(
        <RemovedResourceList
            columns={columns}
            currentPage={0}
            resources={resources}
            loading={false}
            loadRemovedResourcePage={() => {}}
            restoreRessource={() => {}}
            total={2}
            {...props}
        />,
    );

describe('<RemovedResourceList />', () => {
    it('loads the first page of 10 on mount', () => {
        const loadRemovedResourcePage = jest.fn();
        renderList({ loadRemovedResourcePage });

        expect(loadRemovedResourcePage).toHaveBeenCalledWith({
            page: 0,
            perPage: 10,
        });
    });

    it('explains the page when no resource is hidden', () => {
        renderList({ resources: [], total: 0 });

        expect(
            screen.getByText('hidden_resources_empty_title'),
        ).toBeInTheDocument();
    });

    it('shows the date, the reason and the model columns', () => {
        renderList();

        expect(screen.getByText('hidden_at')).toBeInTheDocument();
        expect(screen.getByText('removed_reason')).toBeInTheDocument();
        expect(screen.getByText('Uri')).toBeInTheDocument();
        expect(screen.getByText('Col 2')).toBeInTheDocument();
        expect(
            screen.getByText(moment().add(-1, 'd').format('L')),
        ).toBeInTheDocument();
        expect(screen.getByText('reason1')).toBeInTheDocument();
        expect(screen.getByText('value12')).toBeInTheDocument();
    });

    it('restores a resource by its uri', async () => {
        const restoreRessource = jest.fn();
        renderList({ restoreRessource });

        await userEvent.click(
            screen.getAllByRole('button', { name: 'restore' })[0],
        );
        expect(restoreRessource).toHaveBeenCalledWith('value11');
    });

    it('cannot restore while a restore or a load runs', () => {
        renderList({ loading: true });

        screen
            .getAllByRole('button', { name: 'restore' })
            .forEach((button) => expect(button).toBeDisabled());
    });

    // the grid only holds the current page: the server neither filters nor
    // sorts it
    it('neither filters nor sorts the page', async () => {
        renderList();

        expect(
            screen.queryByRole('button', { name: /filtre|filter/i }),
        ).not.toBeInTheDocument();
        await userEvent.click(screen.getByText('hidden_at'));
        expect(screen.getAllByRole('row')[1]).toHaveTextContent('reason1');
    });
});
