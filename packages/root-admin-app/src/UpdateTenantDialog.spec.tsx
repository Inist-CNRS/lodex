import { screen } from '@testing-library/react';
import UpdateTenantDialog from './UpdateTenantDialog';
import { useUpdateTenant } from './useUpdateTenant';
import { render, userEvent } from './test-utils';

jest.mock('./useUpdateTenant', () => ({ useUpdateTenant: jest.fn() }));

const tenant = {
    _id: 'id-1',
    name: 'theses-2024',
    description: 'Thèses',
    author: 'Camille',
    username: 'admin',
    password: 'secret',
};

describe('UpdateTenantDialog', () => {
    it('saves the description, the author and the credentials', async () => {
        const updateTenant = jest.fn();
        (useUpdateTenant as jest.Mock).mockReturnValue({
            mutate: updateTenant,
            isLoading: false,
        });
        render(
            <UpdateTenantDialog
                isOpen
                tenant={tenant}
                handleClose={jest.fn()}
                handleLogout={jest.fn()}
            />,
        );

        expect(
            screen.getByRole('dialog', {
                name: "Modifier l'instance theses-2024",
            }),
        ).toBeInTheDocument();
        const password = screen.getByLabelText('Mot de passe *');
        expect(password).toHaveValue('secret');
        expect(password).toHaveAttribute('type', 'password');
        await userEvent.click(
            screen.getByRole('button', { name: 'Afficher le mot de passe' }),
        );
        expect(password).toHaveAttribute('type', 'text');

        await userEvent.clear(screen.getByLabelText('Auteur'));
        await userEvent.type(screen.getByLabelText('Auteur'), 'Lou');
        await userEvent.clear(screen.getByLabelText("Nom d'utilisateur *"));
        await userEvent.type(
            screen.getByLabelText("Nom d'utilisateur *"),
            'root',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Enregistrer' }),
        );

        expect(updateTenant).toHaveBeenCalledWith({
            id: 'id-1',
            tenant: {
                description: 'Thèses',
                author: 'Lou',
                username: 'root',
                password: 'secret',
            },
        });
    });

    it('sends nothing more while the update runs', async () => {
        const updateTenant = jest.fn();
        (useUpdateTenant as jest.Mock).mockReturnValue({
            mutate: updateTenant,
            isLoading: true,
        });
        render(
            <UpdateTenantDialog
                isOpen
                tenant={tenant}
                handleClose={jest.fn()}
                handleLogout={jest.fn()}
            />,
        );

        await userEvent.type(screen.getByLabelText('Auteur'), '{Enter}');

        expect(
            screen.getByRole('button', { name: 'Enregistrer' }),
        ).toBeDisabled();
        expect(updateTenant).not.toHaveBeenCalled();
    });
});
