import { SearchForm, type SearchFormProps } from './SearchForm';
// @ts-expect-error TS7016
import { StyleSheetTestUtils } from 'aphrodite';

import { Overview } from '@lodex/common';
import { I18NContext } from '@lodex/frontend-common/i18n/I18NContext.tsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, waitFor, within } from '@testing-library/dom';
import fieldApi from '../api/field';
import { render } from '../test-utils';

jest.mock('../api/field', () => ({
    patchSearchableFields: jest.fn(),
    patchOverview: jest.fn(),
    patchSortOrder: jest.fn(),
}));

// eslint-disable-next-line react/display-name
jest.mock('@lodex/frontend-common/fields/FieldRepresentation', () => () => (
    <div>FieldRepresentation</div>
));

// the result preview card uses aphrodite, which injects styles after the test
beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());
afterEach(() => StyleSheetTestUtils.clearBufferAndResumeStyleInjection());

function TestSearchForm(props: SearchFormProps) {
    return (
        <QueryClientProvider client={new QueryClient()}>
            <SearchForm {...props} />
        </QueryClientProvider>
    );
}

describe('search toggle', () => {
    const fields = [
        { _id: '1', label: 'abstract', name: 'abstract', scope: 'document' },
        { _id: '2', label: 'test2', name: 'test2', scope: 'document' },
    ];

    const getSearchableCheckbox = (container: HTMLElement) =>
        within(
            within(
                container.querySelector(
                    'tr[data-field-label="abstract"]',
                ) as HTMLElement,
            ).getByTestId('toggle-searchable'),
        ).getByRole('checkbox') as HTMLInputElement;

    it('saves the searchable fields with the checked field', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchSearchableFields.mockResolvedValue({ ok: true });

        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        fireEvent.click(getSearchableCheckbox(screen.container));

        expect(fieldApi.patchSearchableFields).toHaveBeenCalledWith([
            fields[0],
        ]);
        await waitFor(() => {
            expect(getSearchableCheckbox(screen.container).checked).toBe(true);
        });
    });

    it('unchecks the field again when the save fails', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchSearchableFields.mockResolvedValue(null);

        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        fireEvent.click(getSearchableCheckbox(screen.container));

        await waitFor(() => {
            expect(fieldApi.patchSearchableFields).toHaveBeenCalled();
        });
        await waitFor(() => {
            expect(getSearchableCheckbox(screen.container).checked).toBe(false);
        });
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

describe('sort order', () => {
    const fields = [
        { _id: '1', label: 'abstract', name: 'abstract', scope: 'document' },
    ];

    beforeEach(() => {
        // @ts-expect-error TS2339
        fieldApi.patchSortOrder.mockReset();
        // @ts-expect-error TS2339
        fieldApi.patchSortOrder.mockResolvedValue({ ok: true });
    });

    it('saves the order of the clicked button', async () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        fireEvent.click(screen.getByRole('button', { name: '↓ desc' }));

        await waitFor(() => {
            expect(fieldApi.patchSortOrder).toHaveBeenCalledWith({
                sortOrder: 'desc',
            });
        });
    });

    it('keeps the order when the selected button is clicked again', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        fireEvent.click(screen.getByRole('button', { name: '↑ asc' }));

        expect(fieldApi.patchSortOrder).not.toHaveBeenCalled();
        expect(
            screen
                .getByRole('button', { name: '↑ asc' })
                .getAttribute('aria-pressed'),
        ).toBe('true');
    });
});
