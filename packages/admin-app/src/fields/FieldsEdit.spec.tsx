import { screen, within } from '@testing-library/react';
import { SCOPE_DATASET, SCOPE_DOCUMENT, SCOPE_GRAPHIC } from '@lodex/common';
import { render, userEvent } from '../test-utils';
import { importFields } from '../import';
import { FieldsEdit } from './FieldsEdit';

jest.mock('../import', () => ({
    ...jest.requireActual('../import'),
    importFields: jest.fn((file: File) => ({
        type: 'TEST_IMPORT_FIELDS',
        payload: file,
    })),
}));

jest.mock('../api/field', () => ({
    duplicateField: jest.fn(),
    patchOverview: jest.fn(),
}));

const field = (name: string, scope: string, display = true, position = 1) => ({
    name,
    label: `Label ${name}`,
    scope,
    display,
    position,
});

const withFields = (...fields: ReturnType<typeof field>[]) => ({
    fields: {
        byName: Object.fromEntries(fields.map((f) => [f.name, f])),
        list: fields.map((f) => f.name),
    },
});

describe('<FieldsEdit />', () => {
    it('shows the page title, the fields and their counts in the dock', () => {
        render(<FieldsEdit filter={SCOPE_GRAPHIC} />, {
            initialState: withFields(
                field('a', SCOPE_GRAPHIC),
                field('b', SCOPE_GRAPHIC, false, 2),
            ),
        });

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'graph_pages',
        );
        expect(screen.getAllByRole('gridcell')).toHaveLength(2);
        expect(screen.getByText(/layout_fields_shown/)).toHaveTextContent(
            'layout_fields_shown+{"smart_count":1} · layout_fields_hidden+{"smart_count":1}',
        );
        expect(
            screen.getByRole('button', { name: 'new_field' }),
        ).toBeInTheDocument();
    });

    it('opens the published data in the dock', async () => {
        render(<FieldsEdit filter={SCOPE_GRAPHIC} />, {
            initialState: withFields(field('a', SCOPE_GRAPHIC)),
        });

        const toggle = screen.getByRole('button', {
            name: 'publication_preview',
        });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
    });

    it('shows an empty state with the add button when the page has no field', () => {
        render(<FieldsEdit filter={SCOPE_DOCUMENT} />, {
            initialState: withFields(),
        });

        expect(screen.getByText('no_field_title')).toBeInTheDocument();
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
        expect(screen.getByTestId('add-field-dropdown')).toBeInTheDocument();
    });

    describe('import of a model from the empty state', () => {
        const loadedData = { parsing: { totalLoadedLines: 10 } };

        it('offers to import a model when the model has no field', async () => {
            render(<FieldsEdit filter={SCOPE_DATASET} />, {
                initialState: { ...withFields(), ...loadedData },
            });

            const file = new File(['[]'], 'model.json', {
                type: 'application/json',
            });
            await userEvent.upload(
                screen.getByLabelText('import_fields'),
                file,
            );
            expect(importFields).toHaveBeenCalledWith(file);
        });

        it('does not offer it when the model has fields on another page', () => {
            render(<FieldsEdit filter={SCOPE_DATASET} />, {
                initialState: {
                    ...withFields(field('a', SCOPE_GRAPHIC)),
                    ...loadedData,
                },
            });
            expect(screen.queryByText('import_fields')).not.toBeInTheDocument();
        });

        it('does not offer it before the data is loaded', () => {
            render(<FieldsEdit filter={SCOPE_DATASET} />, {
                initialState: withFields(),
            });
            expect(screen.queryByText('import_fields')).not.toBeInTheDocument();
        });

        it('does not offer it once the data is published', () => {
            render(<FieldsEdit filter={SCOPE_DATASET} />, {
                initialState: {
                    ...withFields(),
                    ...loadedData,
                    publication: { published: true },
                },
            });
            expect(screen.queryByText('import_fields')).not.toBeInTheDocument();
        });
    });

    it('shows the site title and description card on the home page only', () => {
        const { unmount } = render(<FieldsEdit filter={SCOPE_DATASET} />, {
            initialState: withFields(field('a', SCOPE_DATASET)),
        });
        expect(
            screen.getByRole('heading', { name: 'overview_dataset_card' }),
        ).toBeInTheDocument();
        unmount();

        render(<FieldsEdit filter={SCOPE_GRAPHIC} />, {
            initialState: withFields(field('a', SCOPE_GRAPHIC)),
        });
        expect(
            screen.queryByRole('heading', { name: 'overview_dataset_card' }),
        ).not.toBeInTheDocument();
    });

    it('offers to delete the selected fields', async () => {
        render(<FieldsEdit filter={SCOPE_GRAPHIC} />, {
            initialState: withFields(field('a', SCOPE_GRAPHIC)),
        });

        expect(
            screen.queryByRole('button', { name: 'delete_selected_fields' }),
        ).not.toBeInTheDocument();
        await userEvent.click(
            within(screen.getByRole('gridcell')).getByRole('checkbox', {
                name: 'select_field',
            }),
        );
        expect(
            screen.getByRole('button', { name: 'delete_selected_fields' }),
        ).toBeInTheDocument();
    });

    it('shows the subresource header with its settings and field actions', () => {
        render(
            <FieldsEdit
                filter={SCOPE_DOCUMENT}
                subresourceId="s1"
                subresourceHeader={{
                    title: 'Authors',
                    meta: 'column authors',
                    settings: <button>subresource_settings</button>,
                }}
            />,
            {
                initialState: withFields({
                    ...field('a', SCOPE_DOCUMENT),
                    subresourceId: 's1',
                } as ReturnType<typeof field>),
            },
        );

        const heading = screen.getByRole('heading', { level: 1 });
        expect(heading).toHaveTextContent('Authors');
        expect(screen.getByText('column authors')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'subresource_settings' }),
        ).toBeInTheDocument();
        expect(
            screen.getAllByRole('button', { name: /new_field|add_field/ }),
        ).toHaveLength(1);
    });
});
