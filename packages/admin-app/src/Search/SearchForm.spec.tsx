import { SearchForm, type SearchFormProps } from './SearchForm';

import { Overview, toast } from '@lodex/common';
import { I18NContext } from '@lodex/frontend-common/i18n/I18NContext.tsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import fieldApi from '../api/field';
import { render } from '../test-utils';

jest.mock('../api/field', () => ({
    patchSearchableFields: jest.fn(),
    patchOverview: jest.fn(),
    patchField: jest.fn(),
}));

jest.mock('@lodex/common', () => ({
    ...jest.requireActual('@lodex/common'),
    toast: jest.fn(),
}));

// eslint-disable-next-line react/display-name
jest.mock('@lodex/frontend-common/fields/FieldRepresentation', () => () => (
    <div>FieldRepresentation</div>
));

function TestSearchForm(props: SearchFormProps) {
    return (
        <QueryClientProvider client={new QueryClient()}>
            <SearchForm {...props} />
        </QueryClientProvider>
    );
}

describe('handleSearchInFieldsChange', () => {
    it('should call fieldApi.patchSearchableFields with correct parameters', async () => {
        const fields = [
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
            { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
        ];

        const polyglot = {
            translate: jest.fn().mockReturnValue('searchable_success'),
            locale: 'en' as const,
            setLanguage: jest.fn(),
        };

        // @ts-expect-error TS2339
        fieldApi.patchSearchableFields.mockResolvedValue(true);

        const screen = render(
            <I18NContext.Provider value={polyglot}>
                <TestSearchForm loadField={jest.fn()} fields={fields} />
            </I18NContext.Provider>,
        );

        const autocomplete = screen.getByTestId(
            'autocomplete_search_in_fields',
        );
        const input = within(autocomplete).getByRole('combobox');

        await waitFor(() => {
            autocomplete.focus();
        });

        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'a' } });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchSearchableFields).toHaveBeenCalledWith([
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
        ]);
    });
});

describe('saveSyndication', () => {
    it('should call fieldApi.patchOverview when update title syndication', async () => {
        const fields = [
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
            { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
        ];

        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockResolvedValue(true);

        const polyglot = {
            translate: jest.fn().mockReturnValue('translate'),
            locale: 'en' as const,
            setLanguage: jest.fn(),
        };

        const screen = render(
            <I18NContext.Provider value={polyglot}>
                <TestSearchForm loadField={jest.fn()} fields={fields} />
            </I18NContext.Provider>,
        );

        const autocomplete = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`,
        );
        const input = within(autocomplete).getByRole('combobox');
        autocomplete.focus();

        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'abstract' } });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '1',
            overview: 1,
        });
    });
    it('should call fieldApi.patchOverview when update description syndication', async () => {
        const fields = [
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
            { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
        ];

        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockResolvedValue(true);

        const polyglot = {
            translate: jest.fn().mockReturnValue('search_input'),
            locale: 'en' as const,
            setLanguage: jest.fn(),
        };

        const screen = render(
            <I18NContext.Provider value={polyglot}>
                <TestSearchForm loadField={jest.fn()} fields={fields} />
            </I18NContext.Provider>,
        );

        const autocomplete = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_DESCRIPTION}`,
        );
        const input = within(autocomplete).getByRole('combobox');
        autocomplete.focus();

        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'a' } });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '1',
            overview: 2,
        });
    });
    it('should call fieldApi.patchOverview when update first detail syndication', async () => {
        const fields = [
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
            { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
        ];

        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockResolvedValue(true);

        const polyglot = {
            translate: jest.fn().mockReturnValue('search_input'),
            locale: 'en' as const,
            setLanguage: jest.fn(),
        };

        const screen = render(
            <I18NContext.Provider value={polyglot}>
                <TestSearchForm loadField={jest.fn()} fields={fields} />
            </I18NContext.Provider>,
        );

        const autocomplete = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_1}`,
        );
        const input = within(autocomplete).getByRole('combobox');
        autocomplete.focus();

        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'a' } });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '1',
            overview: 3,
        });
    });

    it('should call fieldApi.patchOverview when update second detail syndication', async () => {
        const fields = [
            {
                _id: '1',
                label: 'abstract',
                name: 'abstract',
                scope: 'document',
            },
            { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
        ];

        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockResolvedValue(true);

        const polyglot = {
            translate: jest.fn().mockReturnValue('search_input'),
            locale: 'en' as const,
            setLanguage: jest.fn(),
        };

        const screen = render(
            <I18NContext.Provider value={polyglot}>
                <TestSearchForm loadField={jest.fn()} fields={fields} />
            </I18NContext.Provider>,
        );

        const autocomplete = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_2}`,
        );
        const input = within(autocomplete).getByRole('combobox');
        autocomplete.focus();

        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'a' } });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });

        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '1',
            overview: 4,
        });
    });
});

describe('facets', () => {
    const fields = [
        { _id: '1', label: 'abstract', name: 'abst', scope: 'collection' },
        {
            _id: '2',
            label: 'year',
            name: 'year',
            scope: 'collection',
            isFacet: true,
        },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('shows the page title and how many facets are on', () => {
        render(<TestSearchForm loadField={jest.fn()} fields={fields} />);

        expect(
            screen.getByRole('heading', { level: 1, name: 'search_page' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('region', { name: 'facets 1' }),
        ).toBeInTheDocument();
    });

    it('turns a field into a facet', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchField.mockResolvedValue(true);
        render(<TestSearchForm loadField={jest.fn()} fields={fields} />);

        const facets = screen.getByRole('region', { name: 'facets 1' });
        fireEvent.click(within(facets).getAllByRole('checkbox')[0]);

        await waitFor(() =>
            expect(fieldApi.patchField).toHaveBeenCalledWith({
                _id: '1',
                isFacet: true,
            }),
        );
        expect(within(facets).getAllByRole('checkbox')[0]).toBeChecked();
    });

    it('unticks the facet again when the save fails', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchField.mockResolvedValue(null);
        render(<TestSearchForm loadField={jest.fn()} fields={fields} />);

        const facets = screen.getByRole('region', { name: 'facets 1' });
        fireEvent.click(within(facets).getAllByRole('checkbox')[0]);

        await waitFor(() =>
            expect(toast).toHaveBeenCalledWith('facet_error', {
                type: 'error',
            }),
        );
        expect(within(facets).getAllByRole('checkbox')[0]).not.toBeChecked();
    });
});
