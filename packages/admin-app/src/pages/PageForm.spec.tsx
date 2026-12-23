import { MemoryRouter } from 'react-router-dom';
import type { Page } from '@lodex/common';
import { render, userEvent } from '../test-utils';
import { PageForm } from './PageForm';

const marine: Page = {
    _id: 'p1',
    name: 'Animaux marins',
    slug: 'animaux-marins',
    visible: true,
};

const setup = (props: Partial<Parameters<typeof PageForm>[0]> = {}) => {
    const onSubmit = jest.fn();
    const screen = render(
        <MemoryRouter>
            <PageForm
                pages={[marine]}
                isSaving={false}
                isPublished
                onSubmit={onSubmit}
                onDelete={jest.fn()}
                {...props}
            />
        </MemoryRouter>,
    );
    return {
        onSubmit,
        user: userEvent.setup(),
        screen,
        name: screen.getByLabelText('page_name *') as HTMLInputElement,
        slug: screen.getByLabelText('page_slug') as HTMLInputElement,
        save: () => screen.getByRole('button', { name: /save/ }),
    };
};

describe('PageForm', () => {
    it('should fill the slug from the name of a new page, then submit a hidden page', async () => {
        const { user, name, slug, save, onSubmit } = setup();
        await user.type(name, 'Chiffres clés');
        expect(slug).toHaveValue('chiffres-cles');

        await user.click(save());
        expect(onSubmit).toHaveBeenCalledWith({
            name: 'Chiffres clés',
            slug: 'chiffres-cles',
            visible: false,
            layout: 'classic',
            searchAndFacets: false,
        });
    });

    it('should leave alone a slug edited by hand', async () => {
        const { user, name, slug } = setup();
        await user.type(name, 'Poissons');
        await user.clear(slug);
        await user.type(slug, 'mer');
        await user.type(name, ' rouges');
        expect(slug).toHaveValue('mer');
    });

    it('should leave alone the slug of a saved page', async () => {
        const { user, name, slug } = setup({ page: marine });
        await user.clear(name);
        await user.type(name, 'Poissons');
        expect(slug).toHaveValue('animaux-marins');
    });

    it.each([
        ['***', 'page_slug_invalid'],
        ['Graph', 'page_slug_reserved'],
        ['Animaux marins', 'page_slug_already_used'],
    ])('should not save a page named %s', async (value, message) => {
        const { user, name, save, screen } = setup();
        await user.type(name, value);
        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(save()).toBeDisabled();
    });

    it('should save a page without changing its own slug', async () => {
        const { user, save, screen, onSubmit } = setup({ page: marine });
        await user.click(screen.getByLabelText('page_visible'));
        await user.click(save());
        expect(onSubmit).toHaveBeenCalledWith({
            name: 'Animaux marins',
            slug: 'animaux-marins',
            visible: false,
            layout: 'classic',
            searchAndFacets: false,
        });
    });

    it('should save the search and facets option of the page', async () => {
        const { user, save, screen, onSubmit } = setup({ page: marine });
        await user.click(screen.getByLabelText('page_search_and_facets'));
        await user.click(save());
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ searchAndFacets: true }),
        );
    });

    it('should save the layout of the page', async () => {
        const { user, save, screen, onSubmit } = setup({ page: marine });
        await user.click(screen.getByLabelText('page_layout'));
        await user.click(
            screen.getByRole('option', { name: 'page_layout_summary' }),
        );
        await user.click(save());
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ layout: 'summary' }),
        );
    });

    it('should keep a change made while the saved page is read again', async () => {
        const hidden = { ...marine, visible: false };
        const { user, save, screen, onSubmit } = setup({ page: hidden });
        await user.click(screen.getByLabelText('page_visible'));
        // the list of the pages is read again after a save
        screen.rerender(
            <MemoryRouter>
                <PageForm
                    page={{ ...hidden, layout: 'summary' }}
                    pages={[marine]}
                    isSaving={false}
                    isPublished
                    onSubmit={onSubmit}
                    onDelete={jest.fn()}
                />
            </MemoryRouter>,
        );
        await user.click(save());
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ visible: true, layout: 'summary' }),
        );
    });

    it.each([
        [true, 1],
        [false, 0],
    ])(
        'should warn of a broken link when the page is visible (%s)',
        async (visible, count) => {
            const { user, slug, screen } = setup({
                page: { ...marine, visible },
            });
            expect(
                screen.queryByText('page_slug_change_warning'),
            ).not.toBeInTheDocument();
            await user.type(slug, '-2');
            expect(
                screen.queryAllByText('page_slug_change_warning'),
            ).toHaveLength(count);
        },
    );

    it('should link to the page of a published site once visible', () => {
        const { screen } = setup({ page: marine });
        expect(screen.getByRole('link', { name: 'page_open' })).toHaveAttribute(
            'href',
            '/instance/default/animaux-marins',
        );
    });

    it.each([
        [{ page: { ...marine, visible: false } }],
        [{ page: marine, isPublished: false }],
        [{}],
    ])('should not link to a page visitors cannot open (%j)', (props) => {
        const { screen } = setup(props);
        expect(screen.queryByRole('link', { name: 'page_open' })).toBeNull();
    });

    it('should ask before deleting', async () => {
        const onDelete = jest.fn();
        const { user, screen } = setup({ page: marine, onDelete });
        await user.click(screen.getByRole('button', { name: 'delete' }));
        expect(onDelete).not.toHaveBeenCalled();
        expect(
            screen.getByText('page_delete_confirm_details'),
        ).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'confirm' }));
        expect(onDelete).toHaveBeenCalledTimes(1);
    });
});
