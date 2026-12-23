import { useState } from 'react';
import { screen, within } from '@testing-library/react';
import { render, userEvent } from '../../test-utils';
import SourceValueRoutine from './SourceValueRoutine';
import SourceValueToggle from './SourceValueToggle';
import type {
    Transformer,
    TransformerDraft,
} from '@lodex/frontend-common/fields/types';

const initialState = {
    fields: {
        list: ['nivm', 'publisher'],
        byName: {
            nivm: {
                _id: '1',
                name: 'nivm',
                label: 'annee',
                scope: 'collection',
            },
            publisher: {
                _id: '2',
                name: 'publisher',
                label: 'publisher',
                scope: 'collection',
            },
        },
    },
};

const transformer = (value: string) => [
    {
        operation: 'ROUTINE',
        args: [{ name: 'value', type: 'string', value }],
    },
];

const StatefulRoutine = ({
    initialValue,
    onChange,
}: {
    initialValue?: string;
    onChange: (transformers: TransformerDraft[]) => void;
}) => {
    const [value, setValue] = useState(initialValue);
    return (
        <SourceValueRoutine
            value={value}
            updateDefaultValueTransformers={(transformers) => {
                setValue(transformers[0].args?.[0].value);
                onChange(transformers);
            }}
        />
    );
};

const pickRoutine = async (name: string) => {
    await userEvent.click(
        screen.getByRole('combobox', { name: 'enter_a_routine_value' }),
    );
    await userEvent.click(await screen.findByText(`r-${name}_title`));
};

const pickField = async (index: number, name: string) => {
    await userEvent.click(
        within(
            screen.getByTestId(`autocomplete_routine_args_${index}`),
        ).getByRole('combobox'),
    );
    await userEvent.click(await screen.findByText(name));
};

describe('SourceValueRoutine', () => {
    it.each(['filter', 'filter-v2'])(
        'configures a single field and a literal value for %s',
        async (routine) => {
            const onChange = jest.fn();
            render(<StatefulRoutine onChange={onChange} />, { initialState });

            await pickRoutine(routine);
            const input = screen.getByRole('textbox', {
                name: 'routine_filter_value',
            });
            expect(input).toBeDisabled();
            expect(
                screen.queryByRole('button', { name: 'add field' }),
            ).not.toBeInTheDocument();

            await pickField(0, 'annee');
            await userEvent.type(input, '2022');
            expect(onChange).toHaveBeenLastCalledWith(
                transformer(`/api/run/${routine}/nivm/2022`),
            );
            expect(input).toHaveValue('2022');
        },
    );

    it('restores a literal value without treating it as another field', async () => {
        const onChange = jest.fn();
        const value = '/api/run/filter-v2/nivm/publisher';
        render(<StatefulRoutine initialValue={value} onChange={onChange} />, {
            initialState,
        });
        expect(
            screen.getByRole('textbox', { name: 'routine_filter_value' }),
        ).toHaveValue('publisher');
        expect(
            screen.queryByTestId('autocomplete_routine_args_1'),
        ).not.toBeInTheDocument();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('restores encoded text and encodes the edited value as one URL argument', async () => {
        const onChange = jest.fn();
        const value = '/api/run/filter/nivm/Science%20%26%20sant%C3%A9/';
        render(<StatefulRoutine initialValue={value} onChange={onChange} />, {
            initialState,
        });
        const input = screen.getByRole('textbox', {
            name: 'routine_filter_value',
        });
        expect(input).toHaveValue('Science & santé');
        expect(onChange).not.toHaveBeenCalled();

        await userEvent.clear(input);
        await userEvent.type(input, 'Éditeur #1?');
        expect(onChange).toHaveBeenLastCalledWith(
            transformer('/api/run/filter/nivm/%C3%89diteur%20%231%3F'),
        );
    });

    it('removes the literal value when switching to another routine', async () => {
        const onChange = jest.fn();
        render(
            <StatefulRoutine
                initialValue="/api/run/filter-v2/nivm/2022"
                onChange={onChange}
            />,
            { initialState },
        );

        await pickRoutine('cross-by');
        expect(
            screen.queryByRole('textbox', { name: 'routine_filter_value' }),
        ).not.toBeInTheDocument();
        expect(onChange).toHaveBeenLastCalledWith(
            transformer('/api/run/cross-by/nivm'),
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'add field' }),
        );
        await pickField(1, '[publisher]');
        expect(onChange).toHaveBeenLastCalledWith(
            transformer('/api/run/cross-by/nivm/publisher'),
        );
    });

    it('recovers the old suffix workaround and replaces it only when edited', async () => {
        const onChange = jest.fn();
        const initialTransformers: Transformer[] = [
            { id: 'routine', ...transformer('/api/run/filter-v2/nivm')[0] },
            {
                id: 'suffix',
                operation: 'SUFFIX',
                args: [{ name: 'with', type: 'string', value: '/2022' }],
            },
        ];
        const LegacyToggle = () => {
            const [transformers, setTransformers] =
                useState(initialTransformers);
            return (
                <SourceValueToggle
                    transformers={transformers}
                    updateTransformers={(next) => {
                        setTransformers(next as Transformer[]);
                        onChange(next);
                    }}
                />
            );
        };

        render(<LegacyToggle />, { initialState });
        const input = screen.getByRole('textbox', {
            name: 'routine_filter_value',
        });
        expect(input).toHaveValue('2022');
        expect(onChange).not.toHaveBeenCalled();
        await userEvent.clear(input);
        await userEvent.type(input, '2023');
        expect(onChange).toHaveBeenLastCalledWith(
            transformer('/api/run/filter-v2/nivm/2023'),
        );
    });

    it('rejects a slash in a literal value because it is a path separator', async () => {
        const onChange = jest.fn();
        render(
            <StatefulRoutine
                initialValue="/api/run/filter-v2/nivm/2022"
                onChange={onChange}
            />,
            { initialState },
        );
        const input = screen.getByRole('textbox', {
            name: 'routine_filter_value',
        });
        await userEvent.type(input, '/');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('does not rewrite an existing routine configuration when it is opened', () => {
        const onChange = jest.fn();
        render(
            <StatefulRoutine
                initialValue="/api/run/cross-by/nivm/publisher/"
                onChange={onChange}
            />,
            { initialState },
        );
        expect(
            screen.getByTestId('autocomplete_routine_args_1'),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('textbox', { name: 'routine_filter_value' }),
        ).not.toBeInTheDocument();
        expect(onChange).not.toHaveBeenCalled();
    });
});
