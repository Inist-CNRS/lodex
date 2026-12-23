import {
    act,
    fireEvent,
    render,
    waitFor,
    within,
} from '@testing-library/react';
import { MemoryRouter, useHistory } from 'react-router-dom';
import { SearchPaneContextProvider } from './SearchPaneContext';
import { useSearchPaneContext } from './useSearchPaneContext';

jest.mock('react-redux', () => {
    const originalModule = jest.requireActual('react-redux');
    return {
        __esModule: true,
        ...originalModule,
        useSelector: jest.fn().mockReturnValue([]),
    };
});

function TestContent() {
    const { selectOne } = useSearchPaneContext();
    const history = useHistory();

    return (
        <>
            <button
                type="button"
                onClick={() =>
                    selectOne({
                        fieldName: 'testColumn',
                        value: 'testValue',
                    })
                }
            >
                Set Filter
            </button>
            <button type="button" onClick={() => history.push('/page2')}>
                Navigate to /page2
            </button>
        </>
    );
}

function TestResultsPane() {
    const { filters, clearFilters } = useSearchPaneContext();
    const filter = filters?.[0];

    return (
        <dialog open={filters?.length > 0}>
            <button type="button" onClick={() => clearFilters()}>
                Clear Filter
            </button>
            <dl role="group" aria-label={filter?.fieldName}>
                <dt role="listitem">{filter?.fieldName}</dt>
                <dd>{JSON.stringify(filter?.value)}</dd>
            </dl>
        </dialog>
    );
}

function BrowseContent() {
    const { browse, browsing, filters, selectOne } = useSearchPaneContext();
    const history = useHistory();

    return (
        <>
            <button type="button" onClick={browse}>
                Browse
            </button>
            <button
                type="button"
                onClick={() =>
                    selectOne({ fieldName: 'testColumn', value: 'testValue' })
                }
            >
                Set Filter
            </button>
            <button type="button" onClick={() => history.push('/page2')}>
                Navigate to /page2
            </button>
            <output>
                {browsing ? 'browsing' : `${filters.length} filters`}
            </output>
        </>
    );
}

describe('SearchPaneContext', () => {
    it('should browse until a filter is selected or the page changes', () => {
        const screen = render(
            <MemoryRouter initialEntries={['/page1']}>
                <SearchPaneContextProvider resultsPane={<></>}>
                    <BrowseContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );
        const output = screen.getByRole('status');

        fireEvent.click(screen.getByRole('button', { name: 'Browse' }));
        expect(output).toHaveTextContent('browsing');

        fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        expect(output).toHaveTextContent('1 filters');

        fireEvent.click(screen.getByRole('button', { name: 'Browse' }));
        expect(output).toHaveTextContent('browsing');

        fireEvent.click(
            screen.getByRole('button', { name: 'Navigate to /page2' }),
        );
        expect(output).toHaveTextContent('0 filters');
    });

    it('should not render the resultsPane when filters is empty', () => {
        const screen = render(
            <MemoryRouter>
                <SearchPaneContextProvider resultsPane={<TestResultsPane />}>
                    <TestContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );

        expect(screen.queryByRole('definition')).toBeNull();
    });

    it('should render the resultsPane when filter is set', async () => {
        const screen = render(
            <MemoryRouter>
                <SearchPaneContextProvider resultsPane={<TestResultsPane />}>
                    <TestContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        });

        await waitFor(() => {
            expect(screen.getByRole('dialog')).toBeVisible();
        });

        const group = screen.getByRole('group', {
            name: 'testColumn',
        });

        expect(group).toBeVisible();

        expect(within(group).getByRole('listitem')).toHaveTextContent(
            'testColumn',
        );
        expect(within(group).getByRole('definition')).toHaveTextContent(
            '"testValue"',
        );
    });

    it('should hide modal when clearing filters', async () => {
        const screen = render(
            <MemoryRouter>
                <SearchPaneContextProvider resultsPane={<TestResultsPane />}>
                    <TestContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );

        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        });

        await waitFor(() => {
            expect(screen.getByRole('dialog')).toBeVisible();
        });

        act(() => {
            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Clear Filter',
                }),
            );
        });

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });

    it('should reset filters on page change', async () => {
        const screen = render(
            <MemoryRouter initialEntries={['/page1']}>
                <SearchPaneContextProvider resultsPane={<TestResultsPane />}>
                    <TestContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );

        // Set a filter
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        });

        await waitFor(() => {
            expect(screen.getByRole('dialog')).toBeVisible();
        });

        // Navigate to a different page
        act(() => {
            fireEvent.click(
                screen.getByRole('button', { name: 'Navigate to /page2' }),
            );
        });

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });

    it('should clear filters when selecting the same field and value', async () => {
        const screen = render(
            <MemoryRouter>
                <SearchPaneContextProvider resultsPane={<TestResultsPane />}>
                    <TestContent />
                </SearchPaneContextProvider>
            </MemoryRouter>,
        );

        // Set a filter
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        });

        await waitFor(() => {
            expect(screen.getByRole('dialog')).toBeVisible();
        });

        // Click the same filter again
        act(() => {
            fireEvent.click(screen.getByRole('button', { name: 'Set Filter' }));
        });

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });
});
