import { fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Routes from './Routes';
import { render } from './test-utils';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';

jest.mock('react-intersection-observer', () => ({
    useInView: () => [null, true],
}));
jest.mock('./Property', () => ({
    __esModule: true,
    default: ({ field }: { field: { name: string } }) => (
        <div data-testid="property">{field.name}</div>
    ),
}));
jest.mock('./annotation/useCanAnnotate', () => ({
    useCanAnnotate: () => false,
}));
jest.mock('./menu/NavBar', () => ({ __esModule: true, default: () => null }));
jest.mock('./breadcrumb/Breadcrumb', () => ({
    __esModule: true,
    default: () => null,
}));
jest.mock('./ScrollToTop', () => ({ __esModule: true, default: () => null }));
jest.mock('./CustomPage', () => ({
    __esModule: true,
    default: () => <div>custom</div>,
}));

const field = (name: string, position: number, more = {}) => ({
    name,
    position,
    display: true,
    scope: 'page',
    pageId: 'p1',
    ...more,
});

const fields = [
    field('second', 2),
    // no published value: added since the last publication
    field('first', 1),
    field('hidden', 3, { display: false }),
    field('other', 4, { pageId: 'p2' }),
    field('text', 6, { pageId: 'p3', label: 'Text' }),
    field('empty', 7, { pageId: 'p3', label: 'Empty' }),
    field('home', 5, { scope: 'dataset', pageId: undefined }),
];

const setup = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes history={{}} />
        </MemoryRouter>,
        {
            initialState: {
                menu: {
                    customRoutes: ['/about'],
                    pages: [
                        { _id: 'p1', name: 'Marine', slug: 'animaux-marins' },
                        { _id: 'p2', name: 'Other', slug: 'animaux' },
                        {
                            _id: 'p3',
                            name: 'Summary',
                            slug: 'sommaire',
                            layout: 'summary',
                        },
                    ],
                },
                fields: {
                    loading: false,
                    published: true,
                    list: fields.map(({ name }) => name),
                    byName: Object.fromEntries(
                        fields.map((value) => [value.name, value]),
                    ),
                },
                characteristic: {
                    characteristics: [
                        { second: 'b', hidden: 'c', home: 'd', text: 'e' },
                    ],
                },
            },
        },
    );

const shown = (screen: ReturnType<typeof setup>) =>
    screen.queryAllByTestId('property').map(({ textContent }) => textContent);

describe('Routes', () => {
    beforeEach(() => {
        StyleSheetTestUtils.suppressStyleInjection();
    });

    it.each([
        ['/', ['home']],
        ['/animaux-marins', ['first', 'second']],
        ['/animaux', ['other']],
        ['/animaux/other', []],
        ['/sommaire', []],
        ['/sommaire/text', ['text']],
        ['/unknown', []],
    ])('should show at %s the fields %j', (path, expected) => {
        expect(shown(setup(path))).toEqual(expected);
    });

    it('should show the page name in the browser tab', () => {
        setup('/animaux-marins');
        expect(String(Helmet.peek().title)).toContain('Marine');
    });

    it('should list the fields of a summary page that have a value, as links', () => {
        const screen = setup('/sommaire');
        const tiles = [
            ...screen.container.querySelectorAll('.graph-summary a'),
        ];
        expect(
            tiles.map((tile) => [tile.textContent, tile.getAttribute('href')]),
        ).toEqual([['Text', '/sommaire/text']]);
    });

    it('should go from a tile to its field, then back to the summary', () => {
        const screen = setup('/sommaire');
        fireEvent.click(screen.getByText('Text'));
        expect(shown(screen)).toEqual(['text']);
        fireEvent.click(screen.getByText('back_to_summary'));
        expect(shown(screen)).toEqual([]);
        expect(screen.getByText('Text')).toBeInTheDocument();
    });

    it('should go back to the summary from a field it does not have', () => {
        const screen = setup('/sommaire/other');
        expect(shown(screen)).toEqual([]);
        expect(screen.getByText('Text')).toBeInTheDocument();
    });

    it('should keep the custom pages', () => {
        const screen = setup('/about');
        expect(screen.getByText('custom')).toBeInTheDocument();
        expect(shown(screen)).toEqual([]);
    });
});
