import { render } from '@testing-library/react';

import { getStore, Wrapper } from '../test-utils';
import AppBar from './AppBar';

jest.mock('../api/field', () => ({}));

describe('AppBar', () => {
    it('minimal shows only the logo', () => {
        const store = getStore({ user: { token: 'x', role: 'admin' } });
        const { queryByRole, getByRole } = render(
            <Wrapper store={store}>
                <AppBar minimal />
            </Wrapper>,
        );

        expect(getByRole('link', { name: 'Lodex' })).toBeTruthy();
        expect(queryByRole('link', { name: /data|données/i })).toBeNull();
        expect(queryByRole('button')).toBeNull();
    });
});
