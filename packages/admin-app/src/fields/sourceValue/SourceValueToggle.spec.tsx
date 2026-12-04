import { useState } from 'react';
import { render, userEvent } from '../../test-utils';
import { screen, waitFor, within } from '@testing-library/react';
import SourceValueToggle from './SourceValueToggle';
import type { Transformer } from '@lodex/frontend-common/fields/types';
import { initialState as precomputedInitialState } from '../../precomputed';

jest.mock('./useGetPreComputedColumns', () => ({
    useGetPreComputedColumns: () => ({
        precomputedFieldNames: ['label', 'count'],
        isLoadingPrecomputedColumns: false,
    }),
}));

const initialState = {
    precomputed: {
        ...precomputedInitialState,
        precomputed: [
            {
                _id: 'pc1',
                name: 'myPrecomputed',
                status: 'FINISHED',
                hasData: true,
            },
        ],
    },
};

const pickOption = async (testId: string, option: string) => {
    await userEvent.click(
        within(screen.getByTestId(testId)).getByRole('combobox'),
    );
    await userEvent.click(await screen.findByRole('option', { name: option }));
};

const pickPrecomputedAndRoutine = async () => {
    await userEvent.click(
        screen.getByRole('button', { name: 'precomputed_processing' }),
    );
    await pickOption('source-value-from-precomputed', 'myPrecomputed');
    await userEvent.click(screen.getByTestId('open-routine-catalog'));
    await userEvent.click(
        screen
            .getByRole('dialog')
            .querySelector(
                '[data-value="/api/run/segments-precomputed/"]',
            ) as Element,
    );
    await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
};

const precomputedTransformer = (
    precomputed: unknown,
    routine: unknown,
    labelColumn: unknown,
    valueColumn: unknown,
) => [
    {
        operation: 'PRECOMPUTED',
        args: [
            { name: 'precomputed', type: 'string', value: precomputed },
            { name: 'routine', type: 'string', value: routine },
            {
                name: 'precomputedLabelColumn',
                type: 'string',
                value: labelColumn,
            },
            {
                name: 'precomputedValueColumn',
                type: 'string',
                value: valueColumn,
            },
        ],
    },
];

const StatefulToggle = ({
    onChange,
}: {
    onChange: (transformers: Transformer[]) => void;
}) => {
    const [transformers, setTransformers] = useState<Transformer[]>([]);
    return (
        <SourceValueToggle
            transformers={transformers}
            updateTransformers={(newTransformers) => {
                setTransformers(newTransformers as Transformer[]);
                onChange(newTransformers as Transformer[]);
            }}
        />
    );
};

describe('SourceValueToggle', () => {
    it('should switch from precomputed to another source', async () => {
        const onChange = jest.fn();
        render(<StatefulToggle onChange={onChange} />);

        await userEvent.click(
            screen.getByRole('button', { name: 'precomputed_processing' }),
        );
        await waitFor(() =>
            expect(onChange).toHaveBeenLastCalledWith([
                expect.objectContaining({ operation: 'PRECOMPUTED' }),
            ]),
        );

        await userEvent.click(
            screen.getByRole('button', { name: 'arbitrary_value' }),
        );
        await waitFor(() =>
            expect(onChange).toHaveBeenLastCalledWith([
                expect.objectContaining({ operation: 'VALUE' }),
            ]),
        );
        expect(
            screen.getByRole('button', { name: 'arbitrary_value' }),
        ).toHaveAttribute('aria-pressed', 'true');
    });

    it('should write the precomputed, the routine and both columns', async () => {
        const onChange = jest.fn();
        render(<StatefulToggle onChange={onChange} />, { initialState });

        await pickPrecomputedAndRoutine();
        await pickOption('source-value-from-precomputed-label-column', 'label');
        await pickOption('source-value-from-precomputed-value-column', 'count');

        await waitFor(() =>
            expect(onChange).toHaveBeenLastCalledWith(
                precomputedTransformer(
                    'myPrecomputed',
                    '/api/run/segments-precomputed/',
                    'label',
                    'count',
                ),
            ),
        );
    });

    it('should not bring back the routine after leaving precomputed', async () => {
        const onChange = jest.fn();
        render(<StatefulToggle onChange={onChange} />, { initialState });

        await pickPrecomputedAndRoutine();
        await userEvent.click(
            screen.getByRole('button', { name: 'arbitrary_value' }),
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'precomputed_processing' }),
        );
        await pickOption('source-value-from-precomputed', 'myPrecomputed');

        expect(screen.getByText('no_routine')).toBeInTheDocument();
        await waitFor(() =>
            expect(onChange).toHaveBeenLastCalledWith(
                precomputedTransformer('myPrecomputed', '', null, null),
            ),
        );
    });
});
