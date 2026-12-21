import { TaskStatus, type TaskStatusType } from '@lodex/common';
import { within } from '@testing-library/dom';
import { render, userEvent } from '../test-utils';
import { PrecomputationPicker } from './PrecomputationPicker';

jest.mock('@lodex/frontend-common/fetch/fetch');

// one precomputation per status, with the chip of the precomputed page
const cases: {
    status: TaskStatusType | '';
    label: string;
    colorClass: string | null;
    disabled: boolean;
}[] = [
    {
        status: '',
        label: 'precomputed_status_not_started',
        colorClass: null,
        disabled: true,
    },
    {
        status: TaskStatus.FINISHED,
        label: 'precomputed_status_done',
        colorClass: 'MuiChip-colorSuccess',
        disabled: false,
    },
    {
        status: TaskStatus.CANCELED,
        label: 'precomputed_status_canceled',
        colorClass: 'MuiChip-colorWarning',
        disabled: true,
    },
    {
        status: TaskStatus.ERROR,
        label: 'precomputed_status_error',
        colorClass: 'MuiChip-colorError',
        disabled: true,
    },
    {
        status: TaskStatus.IN_PROGRESS,
        label: 'precomputed_status_running',
        colorClass: 'MuiChip-colorInfo',
        disabled: true,
    },
    {
        status: TaskStatus.ON_HOLD,
        label: 'precomputed_status_hold',
        colorClass: null,
        disabled: true,
    },
    {
        status: TaskStatus.PAUSED,
        label: 'precomputed_status_paused',
        colorClass: 'MuiChip-colorInfo',
        disabled: true,
    },
    {
        status: TaskStatus.PENDING,
        label: 'precomputed_status_pending',
        colorClass: 'MuiChip-colorWarning',
        disabled: true,
    },
];

const precomputations = cases.map(({ status }, index) => ({
    id: `precomp${index}`,
    name: `Precomp ${index}`,
    status,
}));

describe('PrecomputationPicker', () => {
    it('should show the status chip of the precomputed page, only finished precomputations being enabled', () => {
        const screen = render(
            <PrecomputationPicker
                isLoading={false}
                precomputations={precomputations}
                onSelect={() => {}}
            />,
        );

        const cards = screen.getAllByRole('button');
        expect(cards).toHaveLength(cases.length);
        cases.forEach(({ label, colorClass, disabled }, index) => {
            const card = cards[index];
            expect(card).toHaveTextContent(`Precomp ${index}`);
            const chip = within(card).getByText(label).closest('.MuiChip-root');
            expect(chip).not.toHaveClass('MuiChip-outlined');
            if (colorClass) {
                expect(chip).toHaveClass(colorClass);
            }
            if (disabled) {
                expect(card).toBeDisabled();
            } else {
                expect(card).not.toBeDisabled();
            }
        });
    });

    it('should select a finished precomputation on click', async () => {
        const user = userEvent.setup();
        const onSelect = jest.fn();
        const screen = render(
            <PrecomputationPicker
                isLoading={false}
                precomputations={precomputations}
                onSelect={onSelect}
            />,
        );

        await user.click(screen.getAllByRole('button')[1]);

        expect(onSelect).toHaveBeenCalledWith('precomp1');
    });
});
