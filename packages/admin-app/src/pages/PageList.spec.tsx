import { waitFor } from '@testing-library/dom';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { Route } from 'react-router-dom';
import { render, userEvent } from '../test-utils';
import { PageList } from './PageList';

jest.mock('@lodex/frontend-common/fetch/fetch', () => ({
    __esModule: true,
    default: jest.fn(),
}));
// the grid draws no row in jsdom, which has no layout
jest.mock('@mui/x-data-grid', () => ({
    ...jest.requireActual('@mui/x-data-grid'),
    DataGrid: ({ rows, columns }: { rows: any[]; columns: any[] }) => (
        <ul>
            {rows.map((row) => (
                <li key={row._id}>
                    {row.name}
                    {columns
                        .find(({ field }) => field === 'actions')
                        ?.renderCell({ row })}
                </li>
            ))}
        </ul>
    ),
}));

const rows = (screen: ReturnType<typeof render>) =>
    screen.queryAllByRole('listitem').map(({ textContent }) => textContent);

describe('PageList', () => {
    it('should find a page by its name or slug', async () => {
        (fetch as unknown as jest.Mock).mockResolvedValue({
            response: [
                { _id: '1', name: 'Océans', slug: 'mers', visible: true },
                {
                    _id: '2',
                    name: 'Chiffres clés',
                    slug: 'kpi',
                    visible: false,
                },
            ],
        });
        const user = userEvent.setup();
        const screen = render(<PageList />);
        await waitFor(() => expect(rows(screen)).toHaveLength(2));

        const search = screen.getByLabelText('page_search');
        await user.type(search, 'cles');
        expect(rows(screen)).toEqual(['Chiffres clés']);
        await user.clear(search);
        await user.type(search, 'MERS');
        expect(rows(screen)).toEqual(['Océans']);
    });

    it('should link to the creation of a page', async () => {
        (fetch as unknown as jest.Mock).mockResolvedValue({ response: [] });
        const screen = render(<PageList />);
        expect(
            await screen.findByRole('link', { name: 'new_page' }),
        ).toHaveAttribute('href', '/display/pages/add');
    });

    it('should duplicate a page, reload the fields, then open the copy', async () => {
        const fetchMock = fetch as unknown as jest.Mock;
        fetchMock.mockImplementation(({ method }) =>
            Promise.resolve({
                response:
                    method === 'POST'
                        ? { _id: '2', name: 'Copy', slug: 'copy' }
                        : [{ _id: '1', name: 'Océans', slug: 'mers' }],
            }),
        );
        const user = userEvent.setup();
        const screen = render(
            <>
                <PageList />
                <Route
                    path="/display/pages/:id"
                    render={({ match }) => <p>edit {match.params.id}</p>}
                />
            </>,
        );

        await user.click(
            await screen.findByRole('button', {
                name: 'page_duplicate Océans',
            }),
        );

        expect(await screen.findByText('edit 2')).toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledWith(
            expect.objectContaining({
                url: '/api/page/1/duplicate',
                method: 'POST',
            }),
        );
        // the admin keeps the fields in memory: the copy needs them again
        await waitFor(() =>
            expect(fetchMock.mock.calls.map(([{ url }]) => url)).toContain(
                '/api/field',
            ),
        );
    });
});
