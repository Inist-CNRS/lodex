import { render, userEvent } from '../test-utils';
import { screen } from '@testing-library/react';
import type { CatalogModel } from '@lodex/common';
import { WizardWelcome } from './WizardWelcome';

const models: CatalogModel[] = ['theses', 'hal', 'openalex'].map((id) => ({
    id,
    url: `http://${id}.tar`,
    loader: id,
    importTypes: ['file'],
}));

describe('WizardWelcome', () => {
    it('shows the title, the recommended chip and the models above the start button', () => {
        render(
            <WizardWelcome
                models={models}
                onStart={jest.fn()}
                onManual={jest.fn()}
            />,
        );
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'site_wizard_title',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('site_wizard_theme_recommended')).toHaveClass(
            'MuiChip-label',
        );
        expect(
            screen
                .getByText('site_wizard_theme_recommended')
                .closest('.MuiChip-root'),
        ).toHaveClass('MuiChip-filledPrimary');
        const available = screen.getByText(
            'site_wizard_models_available+{"names":"mc_theses_name, mc_hal_name, mc_openalex_name"}',
        );
        expect(
            available.compareDocumentPosition(
                screen.getByRole('button', { name: 'site_wizard_start' }),
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('starts from the model path', async () => {
        const onStart = jest.fn();
        render(
            <WizardWelcome
                models={models}
                onStart={onStart}
                onManual={jest.fn()}
            />,
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'site_wizard_start' }),
        );
        expect(onStart).toHaveBeenCalledTimes(1);
    });

    it('goes to the manual path', async () => {
        const onManual = jest.fn();
        render(
            <WizardWelcome
                models={models}
                onStart={jest.fn()}
                onManual={onManual}
            />,
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'site_wizard_manual_button' }),
        );
        expect(onManual).toHaveBeenCalledTimes(1);
    });

    it('offers no start without a model', () => {
        render(
            <WizardWelcome
                models={[]}
                onStart={jest.fn()}
                onManual={jest.fn()}
            />,
        );
        expect(
            screen.queryByRole('button', { name: 'site_wizard_start' }),
        ).not.toBeInTheDocument();
        expect(screen.getByText('site_wizard_no_model')).toBeInTheDocument();
    });
});
