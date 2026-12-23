import { FormProvider, useForm } from 'react-hook-form';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import ResourcesGridAdmin, {
    defaultArgs,
    toItemsPerRow,
    toRowsPerPage,
    toSpaceWidth,
} from './ResourcesGridAdmin';
import {
    expectLabelsInOrder,
    precomputed,
    routine,
} from '../resources-common/testFixtures';

jest.mock('../resources-common/useCollectionFields', () => ({
    useCollectionFields: () => [{ _id: '1', name: 'aaaa', label: 'Field A' }],
}));

const similar = precomputed('/api/run/vsimilar-precomputed/');
const other = precomputed('/api/run/vsearch-precomputed/');

const Wrapper = ({
    transformers,
    children,
}: {
    transformers: unknown;
    children: React.ReactNode;
}) => {
    const methods = useForm({ defaultValues: { transformers } });
    return <FormProvider {...methods}>{children}</FormProvider>;
};

const setup = (transformers?: unknown, args: Args = defaultArgs) => {
    const onChange = jest.fn();
    const ui = (
        <TestI18N>
            <ResourcesGridAdmin args={args} onChange={onChange} />
        </TestI18N>
    );
    render(
        transformers ? <Wrapper transformers={transformers}>{ui}</Wrapper> : ui,
    );
    return onChange;
};

type Args = Parameters<typeof ResourcesGridAdmin>[0]['args'];

const similarAdmin = (args: Args) => (
    <TestI18N>
        <Wrapper transformers={similar}>
            <ResourcesGridAdmin args={args} onChange={jest.fn()} />
        </Wrapper>
    </TestI18N>
);

describe('ResourcesGridAdmin', () => {
    it('stores the lines of an information, the others at their default', () => {
        const onChange = setup(other);
        // the grid defaults: 3 lines of title
        expect(
            screen.getByRole('combobox', { name: 'slot_title' }),
        ).toHaveTextContent('lines_count');
        fireEvent.mouseDown(
            screen.getByRole('combobox', { name: 'slot_description' }),
        );
        fireEvent.click(screen.getByRole('option', { name: 'lines_no_limit' }));
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                lines: { title: 3, subtitle: 0, summary: 0, details: 0 },
            }),
        );
    });

    it('shows the similarity section for vsimilar-precomputed', () => {
        setup(similar);
        expect(screen.getByLabelText('max_resources')).toBeInTheDocument();
        expect(
            screen.getByLabelText('similar_min_similarity'),
        ).toBeInTheDocument();
        expect(
            screen.getByLabelText('similar_show_min_similarity'),
        ).toBeInTheDocument();
        expect(
            screen.queryByLabelText('allow_to_load_more'),
        ).not.toBeInTheDocument();
    });

    it('hides the similarity section for another routine', () => {
        setup(other);
        expect(
            screen.queryByLabelText('similar_min_similarity'),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByLabelText('similar_show_min_similarity'),
        ).not.toBeInTheDocument();
        expect(screen.getByLabelText('allow_to_load_more')).toBeInTheDocument();
    });

    it('renders without form context', () => {
        setup();
        expect(screen.getByLabelText('allow_to_load_more')).toBeInTheDocument();
    });

    it('stores the settings in args', async () => {
        const user = userEvent.setup();
        const onChange = setup(similar);

        await user.clear(screen.getByLabelText('max_resources'));
        await user.type(screen.getByLabelText('max_resources'), '7');
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                params: expect.objectContaining({
                    maxResources: 7,
                    maxSize: defaultArgs.params.maxSize,
                }),
            }),
        );

        await user.type(screen.getByLabelText('similar_min_similarity'), '0,5');
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                params: expect.objectContaining({ minSimilarity: 0.5 }),
            }),
        );
    });

    it('stores showMinSimilarity when a minimum is set', async () => {
        const onChange = setup(similar, {
            ...defaultArgs,
            params: { ...defaultArgs.params, minSimilarity: 0.5 },
        });

        await userEvent.click(
            screen.getByLabelText('similar_show_min_similarity'),
        );
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({ showMinSimilarity: true }),
        );
    });

    it.each([undefined, null])(
        'disables showMinSimilarity when the minimum is %p',
        (minSimilarity) => {
            setup(similar, {
                ...defaultArgs,
                params: { ...defaultArgs.params, minSimilarity },
            });
            expect(
                screen.getByLabelText('similar_show_min_similarity'),
            ).toBeDisabled();
        },
    );

    it('caps maxResources at 100', () => {
        const onChange = setup(similar);
        fireEvent.change(screen.getByLabelText('max_resources'), {
            target: { value: '500' },
        });
        expect(onChange.mock.calls.at(-1)[0].params.maxResources).toBe(100);
    });

    it.each(['', '1.5', 'abc'])(
        'clears the minimum (null) when the input is %p',
        (text) => {
            const onChange = setup(similar, {
                ...defaultArgs,
                params: { ...defaultArgs.params, minSimilarity: 0.5 },
            });
            const input = screen.getByLabelText('similar_min_similarity');

            fireEvent.change(input, { target: { value: text } });

            const { params } = onChange.mock.calls.at(-1)[0];
            expect(params.minSimilarity).toBeNull();
            expect(params).toHaveProperty(
                'maxSize',
                defaultArgs.params.maxSize,
            );
        },
    );

    it('shows the new minimum when args change from outside', () => {
        const args = {
            ...defaultArgs,
            params: { ...defaultArgs.params, minSimilarity: 0.5 },
        };
        const { rerender } = render(similarAdmin(args));
        const input = screen.getByLabelText('similar_min_similarity');
        expect(input).toHaveValue('0.5');

        rerender(
            similarAdmin({
                ...args,
                params: { ...defaultArgs.params, minSimilarity: 0.3 },
            }),
        );
        expect(input).toHaveValue('0.3');

        rerender(
            similarAdmin({
                ...args,
                params: { ...defaultArgs.params, minSimilarity: null },
            }),
        );
        expect(input).toHaveValue('');
    });

    it('keeps the typed text while it matches the stored minimum', () => {
        const args = {
            ...defaultArgs,
            params: { ...defaultArgs.params, minSimilarity: 0 },
        };
        const { rerender } = render(
            similarAdmin({ ...args, params: defaultArgs.params }),
        );
        const input = screen.getByLabelText('similar_min_similarity');

        fireEvent.change(input, { target: { value: '0,' } });
        rerender(similarAdmin(args));
        expect(input).toHaveValue('0,');
    });

    it('keeps an invalid text when it clears the minimum', () => {
        const args = {
            ...defaultArgs,
            params: { ...defaultArgs.params, minSimilarity: 0.5 },
        };
        const { rerender } = render(similarAdmin(args));
        const input = screen.getByLabelText('similar_min_similarity');

        fireEvent.change(input, { target: { value: '1.5' } });
        rerender(
            similarAdmin({
                ...args,
                params: { ...args.params, minSimilarity: null },
            }),
        );
        expect(input).toHaveValue('1.5');
    });

    it('does not store a maxResources below 1', () => {
        const onChange = setup(similar, {
            ...defaultArgs,
            params: { ...defaultArgs.params, maxResources: 5 },
        });
        const input = screen.getByLabelText('max_resources');

        fireEvent.change(input, { target: { value: '0' } });
        const last = onChange.mock.calls.at(-1)[0];
        expect(last.params).not.toHaveProperty('maxResources');
    });

    it('loads a full first page by default', () => {
        expect(defaultArgs.params.maxSize).toBe(defaultArgs.pageSize);
    });

    it('stores the rows per page as a page size, copied into maxSize', () => {
        const onChange = setup(other);
        fireEvent.change(
            screen.getByLabelText('resources_grid_rows_per_page'),
            {
                target: { value: '4' },
            },
        );
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                pageSize: 12,
                params: expect.objectContaining({ maxSize: 12 }),
            }),
        );
    });

    it.each([
        [other, true, 'resources_grid_page_summary+{"count":6}'],
        [other, false, 'resources_grid_page_summary_no_more+{"count":6}'],
        // similar resources always paginate, whatever the hidden checkbox
        [similar, false, 'resources_grid_page_summary+{"count":6}'],
    ])(
        'tells how many resources a page shows (load more: %#)',
        (transformers, allowToLoadMore, helper) => {
            setup(transformers, { ...defaultArgs, allowToLoadMore });
            expect(screen.getByText(helper)).toBeInTheDocument();
        },
    );

    it('tells the saved page size of a field saved before the rows', () => {
        // 6 resources in rows of 5: the site shows 6, not 1 row of 5
        setup(other, { ...defaultArgs, itemsPerRow: 5, pageSize: 6 });
        expect(
            screen.getByText('resources_grid_page_summary+{"count":6}'),
        ).toBeInTheDocument();
    });

    it('reads the helps in the field names', () => {
        setup(other);
        expect(
            screen.getByRole('combobox', {
                name: /resources_grid_items_per_row_help/,
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('spinbutton', {
                name: /resources_grid_rows_per_page_help/,
            }),
        ).toBeInTheDocument();
    });

    it('stores the default rows when the input is emptied', () => {
        const onChange = setup(other, { ...defaultArgs, itemsPerRow: 2 });
        fireEvent.change(
            screen.getByLabelText('resources_grid_rows_per_page'),
            {
                target: { value: '' },
            },
        );
        // the 2 rows of a new field, not 6 rows
        expect(onChange.mock.lastCall[0]).toMatchObject({
            pageSize: 4,
            params: { maxSize: 4 },
        });
    });

    it('keeps the rows per page when the resources per row change', async () => {
        const user = userEvent.setup();
        const onChange = setup(undefined, {
            ...defaultArgs,
            itemsPerRow: 3,
            pageSize: 6,
        });

        await user.click(screen.getByLabelText('resources_grid_items_per_row'));
        await user.click(screen.getByRole('option', { name: '5' }));

        expect(onChange.mock.lastCall[0]).toMatchObject({
            itemsPerRow: 5,
            pageSize: 10,
            params: { maxSize: 10 },
        });
    });

    it('keeps the page size of a field saved before the rows when the resources per row change', async () => {
        const user = userEvent.setup();
        // 6 resources in rows of 5: not full rows
        const onChange = setup(undefined, {
            ...defaultArgs,
            itemsPerRow: 5,
            pageSize: 6,
        });

        await user.click(screen.getByLabelText('resources_grid_items_per_row'));
        await user.click(screen.getByRole('option', { name: '3' }));

        expect(onChange.mock.lastCall[0]).toMatchObject({
            itemsPerRow: 3,
            pageSize: 6,
            params: { maxSize: 6 },
        });
    });

    it('stores the resources per row with the matching old spaceWidth', async () => {
        const user = userEvent.setup();
        const onChange = setup(undefined, {
            ...defaultArgs,
            spaceWidth: '20%',
        });

        await user.click(screen.getByLabelText('resources_grid_items_per_row'));
        await user.click(screen.getByRole('option', { name: '2' }));

        expect(onChange.mock.lastCall[0]).toMatchObject({
            itemsPerRow: 2,
            spaceWidth: '50%',
        });
    });

    describe('maximum number of resources', () => {
        const region = (id: string) =>
            document.querySelector(`[aria-labelledby="${id}"]`);

        it('shows the max resources in the display section', () => {
            setup(similar);
            const input = screen.getByLabelText('max_resources');
            expect(
                region('format-field-set-default-param')?.contains(input),
            ).toBe(true);
            expect(region('format-field-set-similarity')?.contains(input)).toBe(
                false,
            );
            expect(
                screen.getByText('max_resources_similar_helper'),
            ).toBeInTheDocument();
        });

        it('shows the max resources for another routine with load more', () => {
            setup(other, { ...defaultArgs, allowToLoadMore: true });
            expect(screen.getByLabelText('max_resources')).toBeInTheDocument();
            expect(
                screen.getByText('max_resources_helper'),
            ).toBeInTheDocument();
        });

        it('hides the max resources for another routine without load more', () => {
            setup(other, { ...defaultArgs, allowToLoadMore: false });
            expect(
                screen.queryByLabelText('max_resources'),
            ).not.toBeInTheDocument();
        });

        it('does not cap maxResources for another routine', () => {
            const onChange = setup(other);
            fireEvent.change(screen.getByLabelText('max_resources'), {
                target: { value: '500' },
            });
            expect(onChange.mock.calls.at(-1)[0].params.maxResources).toBe(500);
        });
    });
});

describe('toItemsPerRow', () => {
    it.each([
        ['10%', 10],
        ['20%', 5],
        ['30%', 3],
        ['50%', 2],
        ['80%', 1],
        ['100%', 1],
    ])(
        'converts an old spaceWidth of %s to %i per row',
        (spaceWidth, count) => {
            expect(toItemsPerRow({ spaceWidth })).toBe(count);
        },
    );

    it('prefers itemsPerRow over spaceWidth', () => {
        expect(toItemsPerRow({ itemsPerRow: 5, spaceWidth: '50%' })).toBe(5);
    });

    it('reads an itemsPerRow stored as a string', () => {
        expect(toItemsPerRow({ itemsPerRow: '5' })).toBe(5);
    });

    it.each([
        [{ spaceWidth: '15%' }, 5],
        [{ spaceWidth: '25%' }, 3],
        [{ itemsPerRow: 4 }, 3],
        [{ itemsPerRow: 20 }, 10],
    ])('brings %j down to the menu choice %i', (args, count) => {
        expect(toItemsPerRow(args)).toBe(count);
    });

    it('falls back to the default without a valid value', () => {
        expect(toItemsPerRow({})).toBe(defaultArgs.itemsPerRow);
        expect(toItemsPerRow({ itemsPerRow: 0, spaceWidth: 'abc' })).toBe(
            defaultArgs.itemsPerRow,
        );
    });
});

describe('toRowsPerPage', () => {
    it.each([
        [{ pageSize: 6, itemsPerRow: 3 }, 2],
        [{ pageSize: 6, itemsPerRow: 5 }, 2],
        [{ pageSize: 9, itemsPerRow: 2 }, 5],
        [{ pageSize: 2, itemsPerRow: 10 }, 1],
        [{ itemsPerRow: 3 }, 2],
    ])('reads %j as %i rows', (args, rows) => {
        expect(toRowsPerPage(args)).toBe(rows);
    });
});

describe('toSpaceWidth', () => {
    it.each([
        [1, '100%'],
        [2, '50%'],
        [3, '30%'],
        [5, '20%'],
        [10, '10%'],
    ])(
        'stores %i per row as %s, read back as the same count',
        (count, width) => {
            expect(toSpaceWidth(count)).toBe(width);
            expect(toItemsPerRow({ spaceWidth: width })).toBe(count);
        },
    );
});

describe('ResourcesGridAdmin displayed information', () => {
    const syndication = routine('/api/run/syndication');
    const custom = routine('https://example.org/x');

    it('shows the toggle for a Lodex routine', () => {
        setup(syndication);
        expect(
            screen.getByLabelText('use_search_syndication_info'),
        ).toBeInTheDocument();
    });

    it('hides the toggle for a custom routine', () => {
        setup(custom);
        expect(
            screen.queryByLabelText('use_search_syndication_info'),
        ).not.toBeInTheDocument();
    });

    it('checks the toggle for a format saved before the setting', () => {
        setup(syndication);
        expect(
            screen.getByLabelText('use_search_syndication_info'),
        ).toBeChecked();
    });
});

describe('ResourcesGridAdmin settings order and wording', () => {
    const syndication = routine('/api/run/syndication');
    it('orders the settings', () => {
        setup(syndication, { ...defaultArgs, loadMoreMode: 'button' });
        expectLabelsInOrder([
            'use_search_syndication_info',
            'slot_title',
            'resources_grid_items_per_row',
            'allow_to_load_more',
            'load_more_mode',
            'resources_grid_rows_per_page',
            'max_resources',
            'open_in_new_tab',
        ]);
    });

    it('shows the sentence under the rows, before the maximum', () => {
        setup(other);
        const sentence = screen.getByText(/^resources_grid_page_summary/);
        const rows = screen.getByLabelText('resources_grid_rows_per_page');
        const max = screen.getByLabelText('max_resources');
        expect(
            rows.compareDocumentPosition(sentence) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
            sentence.compareDocumentPosition(max) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it.each([
        ['button', 'resources_grid_page_summary+{"count":6}'],
        [
            'infiniteScroll',
            'resources_grid_page_summary_infiniteScroll+{"count":6}',
        ],
        ['pagination', 'resources_grid_page_summary_pagination+{"count":6}'],
        ['sidePanel', 'resources_grid_page_summary_sidePanel+{"count":6}'],
        // a field saved before the modes
        [undefined, 'resources_grid_page_summary+{"count":6}'],
    ] as const)('shows the sentence of the %s mode', (loadMoreMode, text) => {
        setup(other, { ...defaultArgs, loadMoreMode });
        expect(screen.getByText(text)).toBeInTheDocument();
    });

    it('names the rows loaded with each scroll in infinite scroll', () => {
        setup(other, { ...defaultArgs, loadMoreMode: 'infiniteScroll' });
        expect(
            screen.getByLabelText('resources_grid_rows_per_scroll'),
        ).toBeInTheDocument();
        expect(
            screen.queryByLabelText('resources_grid_rows_per_page'),
        ).not.toBeInTheDocument();
    });

    it('ignores the mode when loading more is not allowed', () => {
        setup(other, {
            ...defaultArgs,
            allowToLoadMore: false,
            loadMoreMode: 'infiniteScroll',
        });
        expect(
            screen.getByText('resources_grid_page_summary_no_more+{"count":6}'),
        ).toBeInTheDocument();
        expect(
            screen.getByLabelText('resources_grid_rows_per_page'),
        ).toBeInTheDocument();
    });
});
