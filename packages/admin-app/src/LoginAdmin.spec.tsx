import { screen } from '@testing-library/react';
import { useLogin } from '@lodex/frontend-common/user/api/login';
import LoginAdmin from './LoginAdmin.tsx';
import { render, userEvent } from './test-utils.tsx';

jest.mock('@lodex/frontend-common/user/api/login', () => ({
    useLogin: jest.fn(),
}));

const mockUseLogin = (state: Partial<ReturnType<typeof useLogin>> = {}) => {
    const login = jest.fn();
    (useLogin as jest.Mock).mockReturnValue({
        login,
        error: null,
        isLoading: false,
        ...state,
    });
    return login;
};

const signInButton = () => screen.getByRole('button', { name: 'Sign in' });

describe('LoginAdmin', () => {
    it('signs in with the typed credentials', async () => {
        const login = mockUseLogin();
        render(<LoginAdmin />);

        expect(
            screen.getByRole('heading', { name: 'Login' }),
        ).toBeInTheDocument();
        expect(signInButton()).toBeDisabled();

        await userEvent.type(screen.getByLabelText('Username *'), 'admin');
        await userEvent.type(screen.getByLabelText('Password *'), 'secret');
        await userEvent.click(signInButton());

        expect(login).toHaveBeenCalledWith({
            username: 'admin',
            password: 'secret',
        });
    });

    it('signs in with Enter', async () => {
        const login = mockUseLogin();
        render(<LoginAdmin />);

        await userEvent.type(screen.getByLabelText('Username *'), 'admin');
        await userEvent.type(
            screen.getByLabelText('Password *'),
            'secret{Enter}',
        );

        expect(login).toHaveBeenCalledTimes(1);
    });

    it('shows why the sign in failed', () => {
        mockUseLogin({ error: new Error('Unauthorized') });
        render(<LoginAdmin />);

        expect(screen.getByRole('alert')).toHaveTextContent('Unauthorized');
    });

    it('cannot sign in again while signing in', async () => {
        mockUseLogin({ isLoading: true });
        render(<LoginAdmin />);

        await userEvent.type(screen.getByLabelText('Username *'), 'admin');
        await userEvent.type(screen.getByLabelText('Password *'), 'secret');

        expect(signInButton()).toBeDisabled();
    });

    it('links to the instances management', () => {
        mockUseLogin();
        render(<LoginAdmin />);

        const link = screen.getByRole('link', { name: 'root_panel_link' });
        expect(link).toHaveAttribute('href', '/instances');
        // in this tab: no new tab icon
        expect(link).not.toHaveAttribute('target');
        expect(link.querySelector('[data-testid="OpenInNewIcon"]')).toBeNull();
    });
});
