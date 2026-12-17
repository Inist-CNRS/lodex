import { render } from '@testing-library/react';

import { getStore, Wrapper } from '../test-utils';
import AppBar from './AppBar';

jest.mock('../api/field', () => ({}));

describe('AppBar', () => {
    it('minimal shows only the logo while nothing is published', () => {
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

    it('minimal keeps the link to the published site', () => {
        const store = getStore({
            user: { token: 'x', role: 'admin' },
            publication: { published: true },
        });
        const { getByRole, queryByRole } = render(
            <Wrapper store={store}>
                <AppBar minimal />
            </Wrapper>,
        );

        expect(
            getByRole('button', { name: 'navigate_to_published_data' }),
        ).toBeTruthy();
        expect(queryByRole('link', { name: /data|données/i })).toBeNull();
    });
});
