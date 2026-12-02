import { MemoryRouter } from 'react-router';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import { ResourcesGridView } from './ResourcesGridView';

const makeItems = (count: number, withSimilarity: boolean) =>
    Array.from({ length: count }, (_, i) => ({
        id: `uid:/${i}`,
        url: `http://localhost/uid:/${i}`,
        title: `title ${i}`,
        summary: `summary ${i}`,
        ...(withSimilarity ? { similarity: 0.9 - i / 100 } : {}),
    }));

const setup = (props: Partial<Parameters<typeof ResourcesGridView>[0]>) => {
    const filterFormatData = jest.fn();
    render(
        <TestI18N locale="fr">
            <MemoryRouter>
                <ResourcesGridView
                    field={{}}
                    data={[]}
                    total={0}
                    pageSize={3}
                    titleSize={-1}
                    summarySize={-1}
                    openInNewTab={false}
                    spaceWidth="30%"
                    allowToLoadMore={false}
                    filterFormatData={filterFormatData}
                    {...props}
                />
            </MemoryRouter>
        </TestI18N>,
    );
    return filterFormatData;
};

jest.mock('../resources-common/ResourcesExportMenu', () => ({
    // like the real menu, hidden without a field name
    ResourcesExportMenu: ({ field }: { field?: { name?: string } }) =>
        field?.name ? <button>export-menu</button> : null,
}));

const cards = () => screen.queryAllByText(/^title \d+$/);

describe('ResourcesGridView', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    it('renders the export menu', () => {
        setup({
            field: { name: 'similar' },
            data: makeItems(2, false),
            total: 2,
        });

        expect(screen.getByText('export-menu')).toBeInTheDocument();
    });

    describe('similarity mode', () => {
        it('paginates locally and never calls filterFormatData', async () => {
            const filterFormatData = setup({
                data: makeItems(7, true),
                total: 7,
            });

            expect(cards()).toHaveLength(3);
            expect(
                screen.getByText('see_more_result_count', { exact: false })
                    .textContent,
            ).toContain('"shown":3,"total":7');

            await userEvent.click(
                screen.getByRole('button', { name: /see_more_result/ }),
            );
            expect(cards()).toHaveLength(6);
            expect(
                screen.getByRole('button', { name: /see_more_result/ })
                    .textContent,
            ).toContain('"shown":6,"total":7');

            await userEvent.click(
                screen.getByRole('button', { name: /see_more_result/ }),
            );
            expect(cards()).toHaveLength(7);
            expect(
                screen.queryByRole('button', { name: /see_more_result/ }),
            ).not.toBeInTheDocument();
            expect(filterFormatData).not.toHaveBeenCalled();
        });

        it('never gets stuck when total exceeds the received data', async () => {
            setup({ data: makeItems(4, true), total: 10 });

            expect(cards()).toHaveLength(3);
            expect(
                screen.getByRole('button', { name: /see_more_result/ })
                    .textContent,
            ).toContain('"shown":3,"total":4');
            await userEvent.click(
                screen.getByRole('button', { name: /see_more_result/ }),
            );
            expect(cards()).toHaveLength(4);
            expect(
                screen.queryByRole('button', { name: /see_more_result/ }),
            ).not.toBeInTheDocument();
        });

        it.each([
            [
                'shows the sentence when enabled and defined',
                true,
                { minSimilarity: 0.5 },
                '0,50',
            ],
            ['hides the sentence without minSimilarity', true, {}, undefined],
            [
                'hides the sentence without showMinSimilarity',
                undefined,
                { minSimilarity: 0.5 },
                undefined,
            ],
        ])('%s', (_name, showMinSimilarity, params, expected) => {
            setup({
                data: makeItems(2, true),
                total: 2,
                showMinSimilarity,
                params,
            });
            const sentence = screen.queryByText(/min_similarity_sentence/);
            if (expected === undefined) {
                expect(sentence).not.toBeInTheDocument();
            } else {
                expect(sentence?.querySelector('strong')?.textContent).toBe(
                    expected,
                );
            }
        });

        it('shows the default page size when pageSize is invalid', () => {
            setup({
                data: makeItems(10, true),
                total: 10,
                pageSize: null as unknown as number,
            });
            expect(cards()).toHaveLength(6);
        });

        it('shows the formatted similarity degree of each item', () => {
            setup({ data: makeItems(2, true), total: 2 });
            const degrees = screen.getAllByText(/similarity_degree/);
            expect(degrees).toHaveLength(2);
            expect(degrees[0].textContent).toContain('0,90');
        });
    });

    it('keeps the grid class names', () => {
        setup({
            data: makeItems(7, true),
            total: 7,
            showMinSimilarity: true,
            params: { minSimilarity: 0.5 },
        });
        expect(
            document.querySelector('.resources-grid-minSimilarity'),
        ).not.toBeNull();
        expect(
            document.querySelector('.resources-grid-similarity'),
        ).not.toBeNull();
        expect(document.querySelector('.resources-grid-button')).not.toBeNull();
    });

    describe('fewer results', () => {
        it('removes one page with fewer results', async () => {
            setup({ data: makeItems(7, true), total: 7 });
            const more = () =>
                screen.getByRole('button', { name: /see_more_result/ });
            await userEvent.click(more());
            await userEvent.click(more());
            expect(cards()).toHaveLength(7);

            await userEvent.click(
                screen.getByRole('button', { name: 'see_less_result' }),
            );
            expect(cards()).toHaveLength(6);

            await userEvent.click(
                screen.getByRole('button', { name: 'see_less_result' }),
            );
            expect(cards()).toHaveLength(3);
            expect(
                screen.queryByRole('button', { name: 'see_less_result' }),
            ).not.toBeInTheDocument();
        });

        it('passes maxResources to the pagination', () => {
            setup({
                data: makeItems(7, true),
                total: 7,
                params: { maxResources: 5 },
            });
            expect(
                screen.getByRole('button', { name: /see_more_result/ })
                    .textContent,
            ).toContain('"shown":3,"total":5');
        });
    });

    describe('classic mode', () => {
        it('shows no similarity degree', () => {
            setup({ data: makeItems(2, false), total: 2 });
            expect(
                screen.queryByText(/similarity_degree/),
            ).not.toBeInTheDocument();
        });

        it('loads the default page size when pageSize is invalid', async () => {
            const filterFormatData = setup({
                data: makeItems(6, false),
                total: 10,
                allowToLoadMore: true,
                pageSize: null as unknown as number,
            });
            expect(cards()).toHaveLength(6);

            await userEvent.click(
                screen.getByRole('button', { name: /see_more_result/ }),
            );
            // never past the total
            expect(filterFormatData).toHaveBeenCalledWith({ maxSize: 10 });
        });

        it('keeps the current load more behaviour', async () => {
            const filterFormatData = setup({
                data: makeItems(3, false),
                total: 10,
                allowToLoadMore: true,
            });
            expect(cards()).toHaveLength(3);
            const button = screen.getByRole('button', {
                name: /see_more_result/,
            });
            expect(button.textContent).toBe('see_more_result');

            await userEvent.click(button);
            expect(filterFormatData).toHaveBeenCalledWith({ maxSize: 6 });
        });
    });

    describe('resources per row', () => {
        const perRow = () =>
            screen
                .getAllByRole('listitem')
                .map((item) => item.getAttribute('data-items-per-row'));

        it('uses itemsPerRow', () => {
            setup({ data: makeItems(2, false), total: 2, itemsPerRow: 5 });
            expect(perRow()).toEqual(['5', '5']);
        });

        it('converts the old spaceWidth of a field saved before itemsPerRow', () => {
            setup({
                data: makeItems(2, false),
                total: 2,
                spaceWidth: '20%',
            });
            expect(perRow()).toEqual(['5', '5']);
        });
    });
});

describe('ResourcesGridView displayed information', () => {
    beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());

    const syndication = {
        transformers: [
            {
                operation: 'ROUTINE',
                args: [{ name: 'value', value: '/api/run/syndication' }],
            },
        ],
    };
    const custom = {
        transformers: [
            {
                operation: 'ROUTINE',
                args: [{ name: 'value', value: 'https://example.org/x' }],
            },
        ],
    };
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
        setup({ field: syndication, data: [entry], total: 1 });
        expect(screen.getByText('the summary')).toBeInTheDocument();
        expect(screen.queryByText('the subtitle')).not.toBeInTheDocument();
        expect(screen.queryByText('the detail 1')).not.toBeInTheDocument();
    });

    it('shows the subtitle and the details with the setting on', () => {
        setup({
            field: syndication,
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
            field: syndication,
            data: [{ ...entry, title: '' }],
            total: 1,
            useSearchSyndication: false,
        });
        expect(screen.getByText('n/a')).toBeInTheDocument();
    });

    it('shows title and description only for a custom routine', () => {
        setup({
            field: custom,
            data: [entry],
            total: 1,
            useSearchSyndication: true,
        });
        expect(screen.queryByText('the subtitle')).not.toBeInTheDocument();
    });
});
