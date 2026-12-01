import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestI18N } from '../../../i18n/I18NContext';
import DisplayedInfoSettings from './DisplayedInfoSettings';
import type { ResourcesListArgs } from './types';

const fields = [
    { _id: '1', name: 'aaaa', label: 'Field A' },
    { _id: '2', name: 'bbbb', label: 'Field B' },
    { _id: '3', name: 'cccc', label: 'Field C' },
];

const setup = (args: ResourcesListArgs) => {
    const onChange = jest.fn();
    render(
        <TestI18N>
            <DisplayedInfoSettings
                args={args}
                onChange={onChange}
                fields={fields as never}
            />
        </TestI18N>,
    );
    return onChange;
};

const EMPTY_FIELD_PARAMS = {
    titleField: '',
    subtitleField: '',
    summaryField: '',
    detail1Field: '',
    detail2Field: '',
};

describe('DisplayedInfoSettings', () => {
    it('shows no field picker when the toggle is on', () => {
        setup({ useSearchSyndication: true });
        expect(
            screen.getByLabelText('use_search_syndication_info'),
        ).toBeChecked();
        expect(
            screen.queryByLabelText('resource_title'),
        ).not.toBeInTheDocument();
    });

    it('shows the toggle on for a format saved before the setting', () => {
        setup({});
        expect(
            screen.getByLabelText('use_search_syndication_info'),
        ).toBeChecked();
    });

    it('sends an empty name for every field when the toggle is turned off', async () => {
        const onChange = setup({
            useSearchSyndication: true,
            params: { maxSize: 5 },
        });
        await userEvent.click(
            screen.getByLabelText('use_search_syndication_info'),
        );
        expect(onChange).toHaveBeenCalledWith({
            useSearchSyndication: false,
            params: { maxSize: 5, ...EMPTY_FIELD_PARAMS },
        });
    });

    it('shows the five pickers when the toggle is off', () => {
        setup({ useSearchSyndication: false, displayedFields: { title: 'a' } });
        [
            'resource_title',
            'resource_detail_third',
            'resource_description',
            'resource_detail_first',
            'resource_detail_second',
        ].forEach((label) =>
            expect(screen.getByLabelText(label)).toBeInTheDocument(),
        );
    });

    it('sends the chosen field to the routine', async () => {
        const onChange = setup({
            useSearchSyndication: false,
            displayedFields: { title: 'aaaa' },
            params: { ...EMPTY_FIELD_PARAMS, titleField: 'aaaa' },
        });
        await userEvent.click(screen.getByLabelText('resource_description'));
        await userEvent.click(
            within(screen.getByRole('listbox')).getByText(/Field B/),
        );
        expect(onChange).toHaveBeenCalledWith({
            useSearchSyndication: false,
            displayedFields: { title: 'aaaa', summary: 'bbbb' },
            params: {
                ...EMPTY_FIELD_PARAMS,
                titleField: 'aaaa',
                summaryField: 'bbbb',
            },
        });
    });

    it('keeps the chosen fields but stops sending them when the toggle is turned back on', async () => {
        const onChange = setup({
            useSearchSyndication: false,
            displayedFields: { title: 'aaaa' },
            params: { maxSize: 5, ...EMPTY_FIELD_PARAMS, titleField: 'aaaa' },
        });
        await userEvent.click(
            screen.getByLabelText('use_search_syndication_info'),
        );
        expect(onChange).toHaveBeenCalledWith({
            useSearchSyndication: true,
            displayedFields: { title: 'aaaa' },
            params: { maxSize: 5 },
        });
    });

    it('asks for a field when none is chosen', () => {
        setup({ useSearchSyndication: false });
        expect(
            screen.getByText('displayed_fields_required'),
        ).toBeInTheDocument();
    });

    it('does not ask for a field when one is chosen', () => {
        setup({
            useSearchSyndication: false,
            displayedFields: { detail2: 'cccc' },
        });
        expect(
            screen.queryByText('displayed_fields_required'),
        ).not.toBeInTheDocument();
    });
});

describe('DisplayedInfoSettings picker state', () => {
    // keeps the args like the format dialog does
    const Stateful = ({ initial }: { initial: ResourcesListArgs }) => {
        const [args, setArgs] = React.useState(initial);
        return (
            <TestI18N>
                <DisplayedInfoSettings
                    args={args}
                    onChange={setArgs}
                    fields={fields as never}
                />
            </TestI18N>
        );
    };

    it('empties the picker when its field is cleared, staying controlled', async () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        render(<Stateful initial={{ useSearchSyndication: false }} />);
        const input = screen.getByLabelText('resource_description');
        await userEvent.click(input);
        await userEvent.click(
            within(screen.getByRole('listbox')).getByText(/Field B/),
        );
        expect(input).toHaveValue('Field B [bbbb]  ');
        await userEvent.hover(input);
        await userEvent.click(screen.getByLabelText('clear'));
        expect(input).toHaveValue('');
        expect(
            error.mock.calls.filter((args) =>
                String(args[0]).includes('controlled'),
            ),
        ).toEqual([]);
        error.mockRestore();
    });

    it('forgets a chosen field that no longer exists, and asks for a field', () => {
        render(
            <Stateful
                initial={{
                    useSearchSyndication: false,
                    displayedFields: { title: 'gone' },
                    params: { titleField: 'gone' },
                }}
            />,
        );
        expect(
            screen.getByText('displayed_fields_required'),
        ).toBeInTheDocument();
    });

    it('keeps the chosen fields while the field list is not loaded', () => {
        const onChange = jest.fn();
        render(
            <TestI18N>
                <DisplayedInfoSettings
                    args={{
                        useSearchSyndication: false,
                        displayedFields: { title: 'aaaa' },
                    }}
                    onChange={onChange}
                    fields={[]}
                />
            </TestI18N>,
        );
        expect(onChange).not.toHaveBeenCalled();
    });
});
