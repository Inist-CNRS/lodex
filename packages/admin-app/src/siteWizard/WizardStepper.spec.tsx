import { render, userEvent } from '../test-utils';
import { screen, within } from '@testing-library/react';
import { WizardStepper } from './WizardStepper';

const steps = [
    { label: 'Model', summary: 'HAL2LODEX' },
    { label: 'Data', summary: 'a.csv' },
    { label: 'Personalization', optional: true, summary: 'hidden' },
    { label: 'Publication', summary: 'never' },
];

const item = (name: string) =>
    screen.getByText(name).closest('li') as HTMLElement;

describe('WizardStepper', () => {
    it('checks the steps done, with their summary', () => {
        render(<WizardStepper steps={steps} current={2} onLeave={jest.fn()} />);
        for (const [name, summary] of [
            ['Model', 'HAL2LODEX'],
            ['Data', 'a.csv'],
        ]) {
            expect(
                within(item(name)).getByTestId('CheckIcon'),
            ).toBeInTheDocument();
            expect(within(item(name)).getByText(summary)).toBeInTheDocument();
        }
    });

    it('marks the current step, with its optional mention', () => {
        render(<WizardStepper steps={steps} current={2} onLeave={jest.fn()} />);
        expect(item('Personalization')).toHaveAttribute('aria-current', 'step');
        expect(item('Personalization')).toHaveTextContent(
            'site_wizard_step_current · site_wizard_optional',
        );
        expect(screen.queryByText('hidden')).not.toBeInTheDocument();
    });

    it('has no optional mention on a required current step', () => {
        render(<WizardStepper steps={steps} current={1} onLeave={jest.fn()} />);
        expect(item('Data')).toHaveTextContent('site_wizard_step_current');
        expect(item('Data')).not.toHaveTextContent('site_wizard_optional');
    });

    it('shows neither check nor summary for the next steps', () => {
        render(<WizardStepper steps={steps} current={1} onLeave={jest.fn()} />);
        const next = item('Publication');
        expect(within(next).queryByTestId('CheckIcon')).not.toBeInTheDocument();
        expect(next).not.toHaveAttribute('aria-current');
        expect(screen.queryByText('never')).not.toBeInTheDocument();
    });

    it('goes back to a step done on click', async () => {
        const onStepClick = jest.fn();
        render(
            <WizardStepper
                steps={steps}
                current={2}
                onLeave={jest.fn()}
                onStepClick={onStepClick}
            />,
        );
        await userEvent.click(screen.getByRole('button', { name: /Data/ }));
        expect(onStepClick).toHaveBeenCalledWith(1);
    });

    it('offers no click on the current and next steps', () => {
        render(
            <WizardStepper
                steps={steps}
                current={2}
                onLeave={jest.fn()}
                onStepClick={jest.fn()}
            />,
        );
        for (const name of [/Personalization/, /Publication/]) {
            expect(screen.queryByRole('button', { name })).toBeNull();
        }
    });

    it('leaves on click', async () => {
        const onLeave = jest.fn();
        render(<WizardStepper steps={steps} current={0} onLeave={onLeave} />);
        await userEvent.click(
            screen.getByRole('button', { name: 'site_wizard_leave' }),
        );
        expect(onLeave).toHaveBeenCalled();
    });
});
