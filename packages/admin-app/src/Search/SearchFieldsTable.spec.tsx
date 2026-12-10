import { fireEvent, within } from '@testing-library/react';
import { render } from '../test-utils';
import SearchFieldsTable, {
    filterSearchFields,
    type SearchField,
} from './SearchFieldsTable';

const year: SearchField = {
    _id: '1',
    name: 'wnsb',
    label: 'Année de soutenance',
    internalScopes: ['facet', 'chart'],
};
const title: SearchField = {
    _id: '2',
    name: 'ahc1',
    label: 'Titre',
    internalScopes: ['home'],
};
const abstract: SearchField = {
    _id: '3',
    name: 'B2m1',
    label: 'Abstract',
    internalName: 'Résumé FR',
    internalScopes: ['search'],
};
const fields = [year, title, abstract];

const noFilter = {
    query: '',
    tab: 'all' as const,
    scopes: [],
    searchableNames: [],
    facetNames: [],
};

describe('filterSearchFields', () => {
    it('matches the label without accents', () => {
        expect(
            filterSearchFields(fields, { ...noFilter, query: 'annee' }),
        ).toEqual([year]);
    });

    it('matches the code and the internal name', () => {
        expect(
            filterSearchFields(fields, { ...noFilter, query: 'ahc1' }),
        ).toEqual([title]);
        expect(
            filterSearchFields(fields, { ...noFilter, query: 'résumé' }),
        ).toEqual([abstract]);
    });

    it('keeps only searchable fields on the search tab', () => {
        expect(
            filterSearchFields(fields, {
                ...noFilter,
                tab: 'search',
                searchableNames: ['ahc1'],
                facetNames: ['wnsb'],
            }),
        ).toEqual([title]);
    });

    it('accepts fields with a null internal name', () => {
        const imported = { ...title, internalName: null } as never;
        expect(
            filterSearchFields([imported], { ...noFilter, query: 'zzz' }),
        ).toEqual([]);
    });

    it('keeps fields having one of the selected scopes', () => {
        expect(
            filterSearchFields(fields, { ...noFilter, scopes: ['chart'] }),
        ).toEqual([year]);
        expect(filterSearchFields(fields, noFilter)).toEqual(fields);
    });
});

describe('SearchFieldsTable', () => {
    const renderTable = () => {
        const onToggleSearchable = jest.fn();
        const onToggleFacet = jest.fn();
        const screen = render(
            <SearchFieldsTable
                fields={fields}
                searchableNames={['ahc1']}
                facetNames={[]}
                onToggleSearchable={onToggleSearchable}
                onToggleFacet={onToggleFacet}
            />,
        );
        return { screen, onToggleSearchable, onToggleFacet };
    };

    it('calls onToggleFacet with the field of the clicked row', () => {
        const { screen, onToggleFacet } = renderTable();
        const row = screen.container.querySelector(
            'tr[data-field-label="Titre"]',
        ) as HTMLElement;

        fireEvent.click(
            within(within(row).getByTestId('toggle-facet')).getByRole(
                'checkbox',
            ),
        );

        expect(onToggleFacet).toHaveBeenCalledWith(title);
    });

    it('filters the rows on the search scope', () => {
        const { screen } = renderTable();

        fireEvent.click(screen.getByRole('button', { name: 'search_tooltip' }));

        expect(
            screen.container.querySelectorAll('tr[data-field-label]'),
        ).toHaveLength(1);
        expect(
            screen.container.querySelector('tr[data-field-label="Abstract"]'),
        ).toBeTruthy();
    });

    it('shows a message when no field matches the filter', () => {
        const { screen } = renderTable();

        fireEvent.change(
            within(screen.getByTestId('search-fields-filter')).getByRole(
                'textbox',
            ),
            { target: { value: 'zzz' } },
        );

        expect(screen.getByText('search_fields_empty')).toBeTruthy();
    });
});
