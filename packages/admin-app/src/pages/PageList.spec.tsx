import { waitFor } from '@testing-library/dom';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { render, userEvent } from '../test-utils';
import { PageList } from './PageList';

jest.mock('@lodex/frontend-common/fetch/fetch', () => ({
    __esModule: true,
    default: jest.fn(),
}));
// the grid draws no row in jsdom, which has no layout
jest.mock('@mui/x-data-grid', () => ({
    ...jest.requireActual('@mui/x-data-grid'),
    DataGrid: ({ rows }: { rows: { _id: string; name: string }[] }) => (
        <ul>
            {rows.map(({ _id, name }) => (
                <li key={_id}>{name}</li>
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
});
