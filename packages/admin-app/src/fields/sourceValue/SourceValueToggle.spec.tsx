import { useState } from 'react';
import { render, userEvent } from '../../test-utils';
import { screen, waitFor } from '@testing-library/react';
import SourceValueToggle from './SourceValueToggle';
import type { Transformer } from '@lodex/frontend-common/fields/types';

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
});
