import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { TestI18N } from '../i18n/I18NContext';
import InvalidFormat from './InvalidFormat';

const renderAs = (role: string) =>
    render(
        <Provider store={createStore(() => ({ user: { role } }))}>
            <TestI18N>
                <InvalidFormat format={{ name: 'list' }} value="a value" />
            </TestI18N>
        </Provider>,
    );

// A format that can't show its value: a compact warning for the admins only
describe('InvalidFormat', () => {
    it('shows an admin a warning with the format and the value', () => {
        renderAs('admin');
        const alert = screen.getByRole('alert');
        expect(alert).toHaveClass('invalid-format');
        expect(alert).toHaveTextContent('bad_format_error');
        expect(alert).toHaveTextContent('bad_format_details');
        expect(alert).toHaveTextContent('"a value"');
    });

    it('shows nothing to a visitor', () => {
        renderAs('user');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
