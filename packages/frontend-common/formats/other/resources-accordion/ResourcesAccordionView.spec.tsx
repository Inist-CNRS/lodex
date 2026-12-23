import { MemoryRouter } from 'react-router';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import {
    ResourcesAccordionFromFormatData,
    ResourcesAccordionView,
} from './ResourcesAccordionView';

type Item = Parameters<typeof ResourcesAccordionView>[0]['data'][number];

const makeItems = (count: number, withSimilarity: boolean): Item[] =>
    Array.from({ length: count }, (_, i) => ({
        id: `uid:/${i}`,
        url: `http://localhost/uid:/${i}`,
        title: `title ${i}`,
        summary: `summary ${i}`,
        ...(withSimilarity ? { similarity: 0.9 - i / 100 } : {}),
    }));

type Props = Parameters<typeof ResourcesAccordionView>[0];

const ui = (props: Partial<Props>) => (
    <TestI18N locale="fr">
        <MemoryRouter>
            <ResourcesAccordionView
                data={[]}
                total={0}
                pageSize={3}
                openInNewTab={false}
                allowToLoadMore={false}
                filterFormatData={jest.fn()}
                {...props}
            />
        </MemoryRouter>
    </TestI18N>
);

const setup = (props: Partial<Props>) => {
    const filterFormatData = jest.fn();
    const { rerender } = render(ui({ filterFormatData, ...props }));
    return Object.assign(filterFormatData, { rerender });
};

jest.mock('../resources-common/ResourcesExportMenu', () => ({
    // like the real menu, hidden without a field name
    ResourcesExportMenu: ({
        field,
        data,
    }: {
        field?: { name?: string };
        data: { id?: string }[];
    }) =>
        field?.name ? (
            <button title={data.map(({ id }) => id).join(',')}>
                export-menu
            </button>
        ) : null,
}));

const titles = () => screen.queryAllByText(/^title \d+$/);

describe('ResourcesAccordionView', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    it('renders the export menu', () => {
        setup({
            field: { name: 'similar' },
            data: makeItems(2, false),
            total: 2,
        });

        expect(screen.getByText('export-menu')).toBeInTheDocument();
    });

    it('exports the resources it shows, not those without id', () => {
        setup({
            field: { name: 'similar' },
            data: [{ title: 'no id' } as Item, ...makeItems(2, false)],
            total: 3,
        });

        expect(screen.getByText('export-menu')).toHaveAttribute(
            'title',
            'uid:/0,uid:/1',
        );
    });

    it('removes one page with fewer results', async () => {
        setup({ data: makeItems(7, true), total: 7 });
        await userEvent.click(screen.getByText(/see_more_result_count/));
        await userEvent.click(screen.getByText(/see_more_result_count/));
        expect(titles()).toHaveLength(7);

        await userEvent.click(screen.getByText('see_less_result'));
        expect(titles()).toHaveLength(6);

        await userEvent.click(screen.getByText('see_less_result'));
        expect(titles()).toHaveLength(3);
        expect(screen.queryByText('see_less_result')).not.toBeInTheDocument();
    });

    it('passes maxResources to the pagination', () => {
        setup({
            data: makeItems(7, true),
            total: 7,
            params: { maxResources: 5 },
        });
        expect(screen.getByText(/see_more_result_count/).textContent).toContain(
            '"shown":3,"total":5',
        );
    });

    it('shows the first page when the routine sends no total', () => {
        render(
            <TestI18N locale="fr">
                <MemoryRouter>
                    <ResourcesAccordionFromFormatData
                        formatData={{ items: makeItems(5, false) }}
                        pageSize={3}
                        openInNewTab={false}
                        allowToLoadMore
                        filterFormatData={jest.fn()}
                    />
                </MemoryRouter>
            </TestI18N>,
        );
        expect(titles()).toHaveLength(3);
    });

    it('paginates locally in similarity mode', async () => {
        const filterFormatData = setup({ data: makeItems(7, true), total: 7 });
        expect(titles()).toHaveLength(3);
        await userEvent.click(screen.getByText(/see_more_result_count/));
        expect(titles()).toHaveLength(6);
        expect(filterFormatData).not.toHaveBeenCalled();
    });

    it('reloads with a bigger maxSize otherwise', async () => {
        const filterFormatData = setup({
            data: makeItems(3, false),
            total: 10,
            allowToLoadMore: true,
        });
        await userEvent.click(screen.getByText('see_more_result'));
        expect(filterFormatData).toHaveBeenCalledWith({ maxSize: 6 });
    });

    it('shows the similarity degree', () => {
        setup({ data: makeItems(2, true), total: 2 });
        expect(screen.getAllByText(/similarity_degree/)).toHaveLength(2);
    });

    it('shows the minimum sentence only when asked and set', () => {
        setup({
            data: makeItems(2, true),
            total: 2,
            showMinSimilarity: true,
            params: { minSimilarity: 0.5 },
        });
        expect(screen.getByText(/min_similarity_sentence/)).toBeInTheDocument();
    });

    it('hides the minimum sentence when not asked', () => {
        setup({
            data: makeItems(2, true),
            total: 2,
            params: { minSimilarity: 0.5 },
        });
        expect(
            screen.queryByText(/min_similarity_sentence/),
        ).not.toBeInTheDocument();
    });

    it('falls back to 6 items for an invalid pageSize', () => {
        setup({
            data: makeItems(8, true),
            total: 8,
            pageSize: null as unknown as number,
        });
        expect(titles()).toHaveLength(6);
    });

    it('links an external resource to its url', () => {
        setup({
            data: [
                { id: 'https://ext/1', url: 'https://ext/1', title: 'title 1' },
            ],
            total: 1,
        });
        expect(screen.getByText('title 1').closest('a')).toHaveAttribute(
            'href',
            'https://ext/1',
        );
    });

    it('links a local resource to its page', () => {
        setup({ data: makeItems(1, false), total: 1 });
        expect(
            screen.getByText('title 0').closest('a')?.getAttribute('href'),
        ).toMatch(/\/uid:\/0$/);
    });

    it('skips items without id, shows n/a without title, no description without summary', () => {
        setup({
            data: [
                { title: 'title 9', summary: 'no id' },
                { id: 'uid:/1', summary: 'only summary' },
                { id: 'uid:/2', title: 'title 2' },
            ],
            total: 3,
        });
        expect(screen.queryByText('title 9')).not.toBeInTheDocument();
        expect(screen.getByText('n/a')).toBeInTheDocument();
        expect(screen.getByText('title 2')).toBeInTheDocument();
        expect(
            document.querySelectorAll('.search-result-description'),
        ).toHaveLength(1);
    });

    it('leaves items without id out of the "see more" count', () => {
        setup({
            data: [
                ...makeItems(8, true),
                { title: 'no id', similarity: 0.5 },
                { title: 'no id either', similarity: 0.4 },
            ],
            total: 10,
        });
        expect(titles()).toHaveLength(3);
        expect(
            screen.getByText('see_more_result_count+{"shown":3,"total":8}'),
        ).toBeInTheDocument();
    });

    it('renders the resources as a list', () => {
        setup({ data: makeItems(2, false), total: 2 });
        expect(screen.getByRole('list')).toHaveClass(
            'resources-accordion-list',
        );
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('does not carry the unfolded state over to another resource', async () => {
        const { rerender } = setup({ data: makeItems(2, false), total: 2 });
        await userEvent.click(screen.getAllByRole('button')[0]);
        expect(screen.getAllByRole('button')[0]).toHaveAttribute(
            'aria-expanded',
            'true',
        );

        rerender(
            ui({
                data: [
                    { id: 'uid:/c', title: 'title C', summary: 'summary C' },
                    { id: 'uid:/d', title: 'title D', summary: 'summary D' },
                ],
                total: 2,
            }),
        );
        expect(screen.getAllByRole('button')[0]).toHaveAttribute(
            'aria-expanded',
            'false',
        );
    });

    it('shows a resource listed twice without a duplicate key', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        const [item] = makeItems(1, false);
        setup({ data: [item, item], total: 2 });
        expect(titles()).toHaveLength(2);
        expect(error).not.toHaveBeenCalledWith(
            expect.stringContaining('same key'),
            expect.anything(),
        );
        error.mockRestore();
    });

    it('reads the items and the total from formatData', () => {
        render(
            <TestI18N locale="fr">
                <MemoryRouter>
                    <ResourcesAccordionFromFormatData
                        formatData={{ items: makeItems(2, false), total: 2 }}
                        pageSize={3}
                        openInNewTab={false}
                        allowToLoadMore={false}
                        filterFormatData={jest.fn()}
                    />
                </MemoryRouter>
            </TestI18N>,
        );
        expect(titles()).toHaveLength(2);
    });

    it('shows nothing when formatData has no items', () => {
        render(
            <TestI18N locale="fr">
                <MemoryRouter>
                    <ResourcesAccordionFromFormatData
                        formatData={null}
                        pageSize={3}
                        openInNewTab={false}
                        allowToLoadMore={false}
                        filterFormatData={jest.fn()}
                    />
                </MemoryRouter>
            </TestI18N>,
        );
        expect(titles()).toHaveLength(0);
    });

    it('opens in a new tab', () => {
        setup({ data: makeItems(1, false), total: 1, openInNewTab: true });
        expect(screen.getByText('title 0').closest('a')).toHaveAttribute(
            'target',
            '_blank',
        );
    });

    it('renders nothing but the list for empty data', () => {
        setup({});
        expect(screen.queryByText(/see_more_result/)).not.toBeInTheDocument();
        expect(
            document.querySelector('.resources-accordion-list'),
        ).not.toBeNull();
    });
});

describe('ResourcesAccordionView displayed information', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    const routine = (value: string) => ({
        transformers: [
            { operation: 'ROUTINE', args: [{ name: 'value', value }] },
        ],
    });
    const entry = {
        id: 'uid:/0',
        url: 'http://localhost/uid:/0',
        title: 'the title',
        summary: 'the summary',
        subtitle: 'the subtitle',
        detail1: 'the detail 1',
        detail2: 'the detail 2',
    };

    it('shows title and description only for a format saved before the setting', () => {
        setup({
            field: routine('/api/run/syndication'),
            data: [entry],
            total: 1,
        });
        expect(screen.getByText('the summary')).toBeInTheDocument();
        expect(screen.queryByText('the subtitle')).not.toBeInTheDocument();
        expect(screen.queryByText('the detail 1')).not.toBeInTheDocument();
    });

    it('shows the subtitle and the details with the setting on', () => {
        setup({
            field: routine('/api/run/syndication'),
            data: [entry],
            total: 1,
            useSearchSyndication: true,
        });
        expect(screen.getByText('the subtitle')).toBeInTheDocument();
        expect(screen.getByText('the detail 1')).toBeInTheDocument();
        expect(screen.getByText('the detail 2')).toBeInTheDocument();
    });

    it('shows n/a when no title is chosen', () => {
        setup({
            field: routine('/api/run/syndication'),
            data: [{ ...entry, title: '' }],
            total: 1,
            useSearchSyndication: false,
        });
        expect(screen.getByText('n/a')).toBeInTheDocument();
    });

    it('shows title and description only for a custom routine', () => {
        setup({
            field: routine('https://example.org/x'),
            data: [entry],
            total: 1,
            useSearchSyndication: true,
        });
        expect(screen.queryByText('the subtitle')).not.toBeInTheDocument();
    });

    it('shows the similarity degree after the details', () => {
        setup({
            field: routine('/api/run/vsimilar-precomputed/'),
            data: [{ ...entry, similarity: 0.8 }],
            total: 1,
            useSearchSyndication: true,
        });
        const detail = screen.getByText('the detail 1');
        const degree = screen.getByText(/similarity_degree/);
        expect(
            detail.compareDocumentPosition(degree) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });
});

describe('no similar resource above the minimum', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    const similar = {
        transformers: [
            {
                operation: 'PRECOMPUTED',
                args: [
                    {
                        name: 'routine',
                        value: '/api/run/vsimilar-precomputed/',
                    },
                ],
            },
        ],
    };
    const message = () => screen.queryByText(/no_similar_resources/);

    it('names the minimum when nothing reaches it', () => {
        setup({ field: similar, params: { minSimilarity: 0.6 } });
        expect(message()?.textContent).toContain('0,60');
    });

    it('says nothing while loading, with results, without minimum or for another source', () => {
        setup({
            field: similar,
            params: { minSimilarity: 0.6 },
            isLoading: true,
        });
        setup({
            field: similar,
            params: { minSimilarity: 0.6 },
            data: makeItems(1, true),
            total: 1,
        });
        setup({ field: similar, params: {} });
        setup({ field: {}, params: { minSimilarity: 0.6 } });
        expect(message()).not.toBeInTheDocument();
    });
});
