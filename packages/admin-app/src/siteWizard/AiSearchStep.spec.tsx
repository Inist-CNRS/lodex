import { render } from '../test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AiSearchStep } from './AiSearchStep';

describe('AiSearchStep', () => {
    it('should explain the AI search next to its switch', () => {
        render(<AiSearchStep aiSearch onAiSearchChange={jest.fn()} />);
        expect(
            screen.getByRole('checkbox', {
                name: 'site_wizard_ai_search_switch',
            }),
        ).toBeChecked();
        expect(
            screen.getByText('site_wizard_ai_search_help'),
        ).toBeInTheDocument();
    });

    it('should call onAiSearchChange with false when switched off', async () => {
        const onAiSearchChange = jest.fn();
        render(<AiSearchStep aiSearch onAiSearchChange={onAiSearchChange} />);
        await userEvent.click(
            screen.getByRole('checkbox', {
                name: 'site_wizard_ai_search_switch',
            }),
        );
        expect(onAiSearchChange).toHaveBeenCalledWith(false);
    });
});
