import { FormProvider, useForm } from 'react-hook-form';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import ResourcesAccordionAdmin, {
    defaultArgs,
} from './ResourcesAccordionAdmin';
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

type Args = Parameters<typeof ResourcesAccordionAdmin>[0]['args'];

const setup = (transformers?: unknown, args: Args = defaultArgs) => {
    const onChange = jest.fn();
    const ui = (
        <TestI18N>
            <ResourcesAccordionAdmin args={args} onChange={onChange} />
        </TestI18N>
    );
    render(
        transformers ? <Wrapper transformers={transformers}>{ui}</Wrapper> : ui,
    );
    return onChange;
};

describe('ResourcesAccordionAdmin', () => {
    it('shows the similarity section and hides load more for vsimilar-precomputed', () => {
        setup(similar);
        expect(screen.getByLabelText('max_resources')).toBeInTheDocument();
        expect(
            screen.queryByLabelText('allow_to_load_more'),
        ).not.toBeInTheDocument();
    });

    it('shows load more and no similarity section for another routine', () => {
        setup(other);
        expect(screen.getByLabelText('allow_to_load_more')).toBeInTheDocument();
    });

    it('has no width setting', () => {
        setup(other);
        expect(
            screen.queryByLabelText('list_format_select_image_width'),
        ).not.toBeInTheDocument();
    });

    it('stores items per page in pageSize and params.maxSize', () => {
        const onChange = setup(other);
        fireEvent.change(screen.getByLabelText('items_per_page'), {
            target: { value: '9' },
        });
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                pageSize: 9,
                params: expect.objectContaining({ maxSize: 9 }),
            }),
        );
    });

    it('stores how the next resources show', async () => {
        const onChange = setup(other);
        await userEvent.click(screen.getByLabelText('load_more_mode'));
        await userEvent.click(
            screen.getByRole('option', { name: 'load_more_mode_sidePanel' }),
        );
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({ loadMoreMode: 'sidePanel' }),
        );
    });

    it('offers the display of the next resources in similarity mode too', () => {
        setup(similar);
        expect(screen.getByLabelText('load_more_mode')).toBeInTheDocument();
    });

    it('stores open in new tab', async () => {
        const onChange = setup(other);
        await userEvent.click(screen.getByLabelText('open_in_new_tab'));
        expect(onChange).toHaveBeenLastCalledWith(
            expect.objectContaining({ openInNewTab: true }),
        );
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

describe('ResourcesAccordionAdmin displayed information', () => {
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

describe('ResourcesAccordionAdmin settings order and wording', () => {
    const syndication = routine('/api/run/syndication');
    it('orders the settings as the grid ones', () => {
        setup(syndication, { ...defaultArgs, loadMoreMode: 'button' });
        expectLabelsInOrder([
            'use_search_syndication_info',
            'slot_title',
            'allow_to_load_more',
            'load_more_mode',
            'items_per_page',
            'max_resources',
            'open_in_new_tab',
        ]);
    });

    it('names the resources loaded with each scroll in infinite scroll', () => {
        setup(other, { ...defaultArgs, loadMoreMode: 'infiniteScroll' });
        expect(screen.getByLabelText('items_per_scroll')).toBeInTheDocument();
        expect(
            screen.queryByLabelText('items_per_page'),
        ).not.toBeInTheDocument();
    });

    it('keeps "per page" when loading more is not allowed', () => {
        setup(other, {
            ...defaultArgs,
            allowToLoadMore: false,
            loadMoreMode: 'infiniteScroll',
        });
        expect(screen.getByLabelText('items_per_page')).toBeInTheDocument();
    });

    it('keeps "per page" for a field saved before the modes', () => {
        setup(other, { ...defaultArgs, loadMoreMode: undefined });
        expect(screen.getByLabelText('items_per_page')).toBeInTheDocument();
    });
});
