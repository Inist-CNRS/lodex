import { screen } from '@testing-library/react';
import LoginForm from './LoginForm';
import { render, userEvent } from './test-utils';

const signIn = async () => {
    await userEvent.type(screen.getByLabelText("Nom d'utilisateur *"), 'root');
    await userEvent.type(screen.getByLabelText('Mot de passe *'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
};

describe('LoginForm', () => {
    // jsdom has no fetch
    const mockFetch = (response: Partial<Response>) => {
        global.fetch = jest.fn().mockResolvedValue(response);
    };

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('says when the credentials are wrong', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        mockFetch({ ok: false });
        render(<LoginForm />);

        expect(
            screen.getByRole('heading', { name: 'Se connecter' }),
        ).toBeInTheDocument();
        await signIn();

        expect(await screen.findByRole('alert')).toHaveTextContent(
            "Nom d'utilisateur ou mot de passe incorrect",
        );
    });

    it('says when the user is not a root admin', async () => {
        mockFetch({ ok: true, json: async () => ({ role: 'admin' }) });
        render(<LoginForm />);

        await signIn();

        expect(await screen.findByRole('alert')).toHaveTextContent(
            "Cet utilisateur n'a pas accès à la gestion des instances",
        );
    });
});
