import { screen, waitFor, within } from '@testing-library/react';

import { render, userEvent } from '../test-utils';
import { SubresourcePanelView } from './SubresourcePanel';
import type { CandidateColumn } from './subresourceSetup';

const candidates: CandidateColumn[] = [
    { column: 'authors', count: 2, keys: ['id', 'name'], usedBy: null },
    { column: 'tags', count: 3, keys: ['label', 'code'], usedBy: null },
    { column: 'animals', count: 1, keys: ['x'], usedBy: 'Animals' },
];

const renderView = (props = {}) => {
    const onSubmit = jest.fn();
    const onClose = jest.fn();
    const onDelete = jest.fn();
    render(
        <SubresourcePanelView
            mode="create"
            open
            onClose={onClose}
            candidates={candidates}
            isSaving={false}
            error={null}
            onSubmit={onSubmit}
            onDelete={onDelete}
            {...props}
        />,
    );
    return { onSubmit, onClose, onDelete };
};

const choose = async (label: string, option: RegExp | string) => {
    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox', { name: label }));
    await user.click(
        within(screen.getByRole('listbox')).getByRole('option', {
            name: option,
        }),
    );
};

const nameInput = () =>
    screen.getByRole('textbox', { name: /subresource_name/ });

describe('SubresourcePanelView', () => {
    it('offers only the given columns, and disables the used ones', async () => {
        const user = userEvent.setup();
        renderView();
        await user.click(
            screen.getByRole('combobox', { name: 'subresource_column' }),
        );
        const options = within(screen.getByRole('listbox')).getAllByRole(
            'option',
        );
        expect(options).toHaveLength(3);
        expect(options[2]).toHaveAttribute('aria-disabled', 'true');
        expect(options[2]).toHaveTextContent('subresource_used');
    });

    it('prefills the name, the identifier, the fields and the title from the column', async () => {
        renderView();
        await choose('subresource_column', /^authors/);

        expect(nameInput()).toHaveValue('authors');
        expect(
            screen.getByRole('combobox', { name: 'subresource_id' }),
        ).toHaveTextContent('id');
        expect(screen.getByRole('checkbox', { name: 'id' })).toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'name' })).toBeChecked();
        expect(
            screen.getByRole('combobox', { name: 'subresource_page_title' }),
        ).toHaveTextContent('name');
    });

    it('keeps a typed name when the column changes', async () => {
        const user = userEvent.setup();
        renderView();
        await choose('subresource_column', /^authors/);
        await user.clear(nameInput());
        await user.type(nameInput(), 'Writers');
        await choose('subresource_column', /^tags/);

        expect(nameInput()).toHaveValue('Writers');
    });

    it('resets the identifier and the fields when the column changes', async () => {
        renderView();
        await choose('subresource_column', /^authors/);
        await choose('subresource_column', /^tags/);

        expect(
            screen.getByRole('combobox', { name: 'subresource_id' }),
        ).not.toHaveTextContent('id');
        expect(
            screen.queryByRole('checkbox', { name: 'id' }),
        ).not.toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'code' })).toBeChecked();
    });

    it('resets the title to None when its field is unticked', async () => {
        const user = userEvent.setup();
        renderView();
        await choose('subresource_column', /^authors/);
        await user.click(screen.getByRole('checkbox', { name: 'name' }));

        expect(
            screen.getByRole('combobox', { name: 'subresource_page_title' }),
        ).toHaveTextContent('none');
    });

    it('submits the ticked fields and the title', async () => {
        const user = userEvent.setup();
        const { onSubmit } = renderView();
        await choose('subresource_column', /^authors/);
        await user.click(screen.getByRole('checkbox', { name: 'id' }));
        await user.click(screen.getByRole('button', { name: 'create' }));

        expect(onSubmit).toHaveBeenCalledWith({
            resource: { name: 'authors', path: 'authors', identifier: 'id' },
            fields: ['name'],
            titleField: 'name',
        });
    });

    it('requires a name and a column', async () => {
        const user = userEvent.setup();
        renderView();
        const create = screen.getByRole('button', { name: 'create' });
        expect(create).toBeDisabled();

        await choose('subresource_column', /^authors/);
        expect(create).toBeEnabled();

        await user.clear(nameInput());
        expect(create).toBeDisabled();
    });

    it('offers a column with no object in the excerpt, saying so', async () => {
        const user = userEvent.setup();
        renderView({
            candidates: [
                ...candidates,
                { column: 'notes', count: 0, keys: [], usedBy: null },
            ],
        });
        await user.click(
            screen.getByRole('combobox', { name: 'subresource_column' }),
        );

        expect(
            within(screen.getByRole('listbox')).getByRole('option', {
                name: /^notes/,
            }),
        ).toHaveTextContent('subresource_no_object');
    });

    it('says when no column can make a subresource', () => {
        renderView({ candidates: [] });
        expect(screen.getByText('subresource_no_column')).toBeInTheDocument();
    });

    it('cannot be closed while saving', async () => {
        const user = userEvent.setup();
        const { onClose } = renderView({ isSaving: true });
        await user.click(screen.getByRole('button', { name: 'close' }));

        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'cancel' })).toBeDisabled();
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    it('shows the error', () => {
        renderView({ error: 'Boom' });
        expect(screen.getByText('Boom')).toBeInTheDocument();
    });

    describe('edit mode', () => {
        const subresource = {
            _id: 's1',
            name: 'Authors',
            path: 'authors',
            identifier: 'id',
        };
        const renderEdit = () =>
            renderView({
                mode: 'edit',
                initialValues: subresource,
            });

        it('shows no fields nor title', () => {
            renderEdit();
            expect(
                screen.queryByRole('checkbox', { name: 'id' }),
            ).not.toBeInTheDocument();
            expect(
                screen.queryByRole('combobox', {
                    name: 'subresource_page_title',
                }),
            ).not.toBeInTheDocument();
        });

        it('saves the settings unchanged', async () => {
            const user = userEvent.setup();
            const { onSubmit } = renderEdit();
            await user.click(screen.getByRole('button', { name: 'save' }));

            expect(onSubmit).toHaveBeenCalledWith({
                resource: {
                    name: 'Authors',
                    path: 'authors',
                    identifier: 'id',
                },
                fields: [],
                titleField: null,
            });
        });

        it('keeps the current column when the data no longer has it', () => {
            renderView({
                mode: 'edit',
                initialValues: { ...subresource, path: 'gone' },
            });
            expect(
                screen.getByRole('combobox', { name: 'subresource_column' }),
            ).toHaveTextContent('gone');
        });

        it('saves an old subresource that has no column', async () => {
            const user = userEvent.setup();
            const { onSubmit } = renderView({
                mode: 'edit',
                candidates: [],
                initialValues: { ...subresource, path: '' },
            });
            await user.clear(nameInput());
            await user.type(nameInput(), 'Writers');
            await user.click(screen.getByRole('button', { name: 'save' }));

            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({
                    resource: { name: 'Writers', path: '', identifier: 'id' },
                }),
            );
        });

        it('deletes after confirm', async () => {
            const user = userEvent.setup();
            const { onDelete } = renderEdit();
            await user.click(screen.getByRole('button', { name: 'delete' }));
            await waitFor(() =>
                expect(
                    screen.getByText('confirm_delete_subresource'),
                ).toBeInTheDocument(),
            );
            const buttons = screen.getAllByRole('button', { name: 'delete' });
            await user.click(buttons[buttons.length - 1]);

            expect(onDelete).toHaveBeenCalled();
        });
    });
});
