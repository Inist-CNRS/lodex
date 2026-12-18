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
            overviewLines: 1,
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
            overviewLines: 3,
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
            overviewLines: 1,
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
            overviewLines: 1,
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

describe('slot lines', () => {
    const fields = [
        {
            _id: '1',
            label: 'Titre',
            name: 'Q98n',
            scope: 'collection',
            overview: Overview.RESOURCE_TITLE,
            overviewLines: 2,
        },
        {
            _id: '2',
            label: 'Auteur',
            name: 'aut1',
            scope: 'collection',
            overview: Overview.RESOURCE_DETAIL_1,
        },
        {
            _id: '3',
            label: 'Date',
            name: 'dat1',
            scope: 'collection',
            overview: Overview.RESOURCE_DETAIL_2,
        },
    ];

    const linesSelect = (screen: ReturnType<typeof render>, slot: string) =>
        screen.getByRole('combobox', { name: `max_lines – ${slot}` });

    it('shows the lines of each slot, the defaults when none is saved', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        expect(linesSelect(screen, 'slot_title')).toHaveTextContent(
            'lines_count',
        );
        // no field in the slot: nothing to store the lines on
        expect(linesSelect(screen, 'slot_subtitle')).toHaveAttribute(
            'aria-disabled',
            'true',
        );
    });

    it('saves the lines of the details on both detail fields', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockClear().mockResolvedValue(true);
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        fireEvent.mouseDown(linesSelect(screen, 'slot_details'));
        fireEvent.click(screen.getAllByRole('option')[5]);

        await waitFor(() =>
            expect(fieldApi.patchOverview).toHaveBeenCalledTimes(2),
        );
        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '2',
            overview: Overview.RESOURCE_DETAIL_1,
            overviewLines: 5,
        });
        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '3',
            overview: Overview.RESOURCE_DETAIL_2,
            overviewLines: 5,
        });
    });

    it('keeps the lines of a slot when its field changes', async () => {
        // @ts-expect-error TS2339
        fieldApi.patchOverview.mockClear().mockResolvedValue(true);
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        const autocomplete = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`,
        );
        const input = within(autocomplete).getByRole('combobox');
        autocomplete.focus();
        await waitFor(() => {
            fireEvent.change(input, { target: { value: 'Auteur' } });
        });
        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'ArrowDown' });
        });
        await waitFor(() => {
            fireEvent.keyDown(autocomplete, { key: 'Enter' });
        });

        expect(fieldApi.patchOverview).toHaveBeenCalledWith({
            _id: '2',
            overview: Overview.RESOURCE_TITLE,
            overviewLines: 2,
        });
    });
});

describe('result display', () => {
    const fields = [
        {
            _id: '1',
            label: 'Titre',
            name: 'Q98n',
            scope: 'collection',
            overview: Overview.RESOURCE_TITLE,
        },
    ];

    it('shows the field of a slot with its code apart', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        const titleSlot = screen.getByTestId(
            `autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`,
        );

        expect(
            (within(titleSlot).getByRole('combobox') as HTMLInputElement).value,
        ).toBe('Titre');
        expect(within(titleSlot).getByText('Q98n')).toBeTruthy();
    });

    it('labels each slot outside its field', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        expect(screen.getByLabelText('slot_title')).toBe(
            within(
                screen.getByTestId(
                    `autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`,
                ),
            ).getByRole('combobox'),
        );
        expect(screen.getByLabelText('resource_sort_default')).toBe(
            within(
                screen.getByTestId('autocomplete_resource_sort_field'),
            ).getByRole('combobox'),
        );
        expect(screen.container.querySelector('.MuiInputLabel-root')).toBe(
            null,
        );
    });

    it('sorts by relevance when no sort field is chosen', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );

        expect(
            within(screen.getByTestId('autocomplete_resource_sort_field'))
                .getByRole('combobox')
                .getAttribute('placeholder'),
        ).toBe('resource_sort_none');
    });
});

describe('side menu', () => {
    const fields = [
        {
            _id: '1',
            label: 'Titre',
            name: 'Q98n',
            scope: 'collection',
            overview: Overview.RESOURCE_TITLE,
            searchable: true,
        },
        {
            _id: '2',
            label: 'Note',
            name: 'bZE+',
            scope: 'collection',
            isFacet: true,
        },
    ];

    beforeEach(() => {
        Element.prototype.scrollIntoView = jest.fn();
    });

    it('sums up each section under its title', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        const nav = screen.getByRole('navigation');

        expect(
            within(nav).getByText(
                'search_menu_fields_summary+{"count":2,"search":1,"facets":1}',
            ),
        ).toBeTruthy();
        expect(
            within(nav).getByText(
                'search_menu_result_summary+{"count":1,"sort":"sort_relevance"}',
            ),
        ).toBeTruthy();
    });

    it('marks the clicked section as the current one', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={fields} />,
        );
        const [fieldsEntry, resultEntry] = within(
            screen.getByRole('navigation'),
        ).getAllByRole('button');
        expect(fieldsEntry.getAttribute('aria-current')).toBe('true');

        fireEvent.click(resultEntry);

        expect(resultEntry.getAttribute('aria-current')).toBe('true');
        expect(fieldsEntry.getAttribute('aria-current')).toBe(null);
    });
});

describe('page layout', () => {
    it('puts the page title beside the menu, not above it', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={[]} />,
        );
        const title = screen.getByRole('heading', { level: 1 });

        expect(title.textContent).toBe('search_page');
        expect(
            screen.getByRole('navigation').compareDocumentPosition(title) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('titles each section outside its box', () => {
        const screen = render(
            <TestSearchForm loadField={jest.fn()} fields={[]} />,
        );

        ['search_fields_section', 'result_display_section'].forEach((name) =>
            expect(
                screen
                    .getByRole('heading', { level: 2, name })
                    .closest('.MuiPaper-root'),
            ).toBe(null),
        );
    });
});
