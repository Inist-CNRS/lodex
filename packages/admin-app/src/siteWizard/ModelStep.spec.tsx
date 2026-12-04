import { render, userEvent } from '../test-utils';
import { screen } from '@testing-library/react';
import type { CatalogModel } from '@lodex/common';
import { matchesModelSearch, ModelStep } from './ModelStep';

const models: CatalogModel[] = [
    { id: 'a', url: 'http://a.tar', loader: 'la', importTypes: ['file'] },
    { id: 'b', url: 'http://b.tar', loader: 'lb', importTypes: ['file'] },
];

describe('matchesModelSearch', () => {
    it.each([
        ['Thèses.fr', 'theses', true],
        ['HAL2LODEX', 'hal', true],
        ['OpenAlex', 'thèses', false],
        ['OpenAlex', '', true],
    ])('%s with "%s" is %s', (name, search, expected) => {
        expect(matchesModelSearch(name, search)).toBe(expected);
    });
});

describe('ModelStep', () => {
    const renderStep = (props = {}) =>
        render(
            <ModelStep
                models={models}
                selectedId=""
                onSelect={jest.fn()}
                onManual={jest.fn()}
                {...props}
            />,
        );

    it('should list a radio per model and call onSelect', async () => {
        const onSelect = jest.fn();
        renderStep({ onSelect });
        expect(screen.getByRole('radiogroup')).toBeInTheDocument();
        expect(
            screen.getAllByRole('radio').map((r) => r.getAttribute('value')),
        ).toEqual(['a', 'b']);
        await userEvent.click(screen.getByRole('radio', { name: 'mc_b_name' }));
        expect(onSelect).toHaveBeenCalledWith('b');
    });

    it('should filter the models with the search', async () => {
        renderStep();
        await userEvent.type(
            screen.getByLabelText('site_wizard_model_search'),
            'mc_a',
        );
        expect(screen.getAllByRole('radio')).toHaveLength(1);
        expect(
            screen.getByRole('radio', { name: 'mc_a_name' }),
        ).toBeInTheDocument();
    });

    it('should display a message when nothing matches the search', async () => {
        renderStep();
        await userEvent.type(
            screen.getByLabelText('site_wizard_model_search'),
            'zzz',
        );
        expect(screen.queryByRole('radio')).not.toBeInTheDocument();
        expect(
            screen.getByText('site_wizard_model_no_result'),
        ).toBeInTheDocument();
    });

    it('should display a message when there is no model', () => {
        renderStep({ models: [] });
        expect(screen.getByText('site_wizard_no_model')).toBeInTheDocument();
    });

    it('should call onManual from the manual link', async () => {
        const onManual = jest.fn();
        renderStep({ onManual });
        await userEvent.click(
            screen.getByRole('button', { name: 'site_wizard_manual_link' }),
        );
        expect(onManual).toHaveBeenCalled();
    });
});
