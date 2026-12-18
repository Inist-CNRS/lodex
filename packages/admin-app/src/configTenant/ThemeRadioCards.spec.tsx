import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { screen } from '@testing-library/react';
import { render, userEvent } from '../test-utils';
import { ThemeRadioCards } from './ThemeRadioCards';
import { type AvailableTheme } from './useGetAvailableThemes';

const themes = [
    {
        value: 'default',
        name: { en: 'System', fr: 'Système' },
        description: { en: 'System theme', fr: 'Thème système' },
        defaultVariables: {},
        palette: { primary: '#7dbd42' },
    },
    {
        value: 'nougat',
        name: { en: 'Nougat', fr: 'Nougat' },
        description: { en: 'Nougat theme', fr: 'Thème Nougat' },
        defaultVariables: {},
    },
] as AvailableTheme[];

const renderCards = (onChange = jest.fn()) => {
    render(
        <TestI18N>
            <h2 id="title">theme</h2>
            <ThemeRadioCards
                themes={themes}
                value="default"
                onChange={onChange}
                labelledBy="title"
            />
        </TestI18N>,
    );
    return onChange;
};

describe('ThemeRadioCards', () => {
    it('checks the radio of the value', () => {
        renderCards();
        expect(screen.getByRole('radio', { name: /^System/ })).toBeChecked();
        expect(
            screen.getByRole('radio', { name: /^Nougat/ }),
        ).not.toBeChecked();
    });

    it('picks a theme from its card', async () => {
        const onChange = renderCards();
        await userEvent.click(screen.getByText('Nougat theme'));
        expect(onChange).toHaveBeenCalledWith('nougat');
    });

    it('picks a theme with the keyboard', async () => {
        const onChange = renderCards();
        await userEvent.tab();
        await userEvent.keyboard('{ArrowDown}');
        expect(onChange).toHaveBeenCalledWith('nougat');
    });
});
