import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { render } from '../test-utils';
import { ColumnAutocomplete, MAX_SHOWN_OPTIONS } from './ColumnAutocomplete';

const COLUMNS = Array.from({ length: 120 }, (_, i) => `column_${i}`).concat([
    'Année',
    'title',
]);

const Single = ({ onChange }: { onChange(value: string | null): void }) => {
    const [value, setValue] = useState<string | null>(null);
    return (
        <ColumnAutocomplete
            label="Source"
            options={COLUMNS}
            value={value}
            onChange={(next) => {
                setValue(next);
                onChange(next);
            }}
        />
    );
};

const Multiple = () => {
    const [value, setValue] = useState<string[]>([]);
    return (
        <ColumnAutocomplete
            multiple
            label="Sources"
            options={COLUMNS}
            value={value}
            onChange={setValue}
        />
    );
};

// the input is focused while the user types (MUI resets an unfocused input)
const type = (text: string) => {
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: text } });
};

// the matched part of an option is in a <mark>: match on the whole text
const option = (text: string) =>
    screen
        .queryAllByRole('option', { hidden: true })
        .find((element) => element.textContent === text);

describe('ColumnAutocomplete', () => {
    it('shows the first columns only, with the count of the others', () => {
        render(<Single onChange={jest.fn()} />);
        fireEvent.mouseDown(screen.getByRole('combobox'));

        expect(screen.getAllByRole('option')).toHaveLength(MAX_SHOWN_OPTIONS);
        expect(
            screen.getByText('autocomplete_count+{"count":122,"total":122}'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                `autocomplete_more+{"count":${122 - MAX_SHOWN_OPTIONS}}`,
            ),
        ).toBeInTheDocument();
    });

    it('searches ignoring case and accents', () => {
        render(<Single onChange={jest.fn()} />);
        type('annee');

        const options = screen.getAllByRole('option');
        expect(options).toHaveLength(1);
        expect(options[0]).toHaveTextContent('Année');
        expect(options[0].querySelector('mark')).toHaveTextContent('Année');
    });

    it('does not highlight a wrong part of a name with decomposed accents', () => {
        const name = 'résumé';
        render(
            <ColumnAutocomplete
                label="Source"
                options={[name]}
                value={null}
                onChange={jest.fn()}
            />,
        );
        type('sum');

        const [found] = screen.getAllByRole('option');
        expect(found).toHaveTextContent(name);
        expect(found.querySelector('mark')).toBeNull();
    });

    it('picks a column', () => {
        const onChange = jest.fn();
        render(<Single onChange={onChange} />);
        type('titl');
        fireEvent.click(option('title')!);

        expect(onChange).toHaveBeenCalledWith('title');
        expect(screen.getByRole('combobox')).toHaveValue('title');
    });

    it('picks several columns and leaves the chosen ones out of the list', () => {
        render(<Multiple />);
        type('title');
        fireEvent.click(option('title')!);

        expect(
            screen.getByRole('button', { name: 'title' }),
        ).toBeInTheDocument();
        type('title');
        expect(option('title')).toBeUndefined();
    });
});
