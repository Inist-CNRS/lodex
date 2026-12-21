import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TestI18N } from '../../../i18n/I18NContext';
import MaxResourcesField from './MaxResourcesField';
import type { ResourcesListArgs } from './types';

const setup = (isSimilar: boolean, args: ResourcesListArgs = {}) => {
    const onChange = jest.fn();
    render(
        <TestI18N>
            <MaxResourcesField
                args={args}
                onChange={onChange}
                isSimilar={isSimilar}
            />
        </TestI18N>,
    );
    return onChange;
};

describe('MaxResourcesField', () => {
    it('shows 10 for similar resources when nothing is saved', () => {
        setup(true);
        expect(screen.getByLabelText('max_resources')).toHaveValue(10);
    });

    it('lets the admin empty the field and type another maximum', async () => {
        const user = userEvent.setup();
        const onChange = setup(true);
        const input = screen.getByLabelText('max_resources');
        await user.clear(input);
        expect(input).toHaveValue(null);
        await user.type(input, '25');
        expect(input).toHaveValue(25);
        expect(onChange.mock.calls.at(-1)[0].params.maxResources).toBe(25);
    });

    it('shows the saved maximum again once the field is left', async () => {
        const user = userEvent.setup();
        setup(true);
        const input = screen.getByLabelText('max_resources');
        await user.clear(input);
        await user.tab();
        expect(input).toHaveValue(10);
    });

    it('caps a similar maximum at 100', () => {
        const onChange = setup(true);
        fireEvent.change(screen.getByLabelText('max_resources'), {
            target: { value: '150' },
        });
        expect(onChange.mock.calls.at(-1)[0].params.maxResources).toBe(100);
    });

    it('stays empty for another source', () => {
        setup(false);
        expect(screen.getByLabelText('max_resources')).toHaveValue(null);
    });
});
