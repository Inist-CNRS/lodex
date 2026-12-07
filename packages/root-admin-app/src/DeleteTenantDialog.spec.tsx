import { screen } from '@testing-library/react';
import DeleteTenantDialog from './DeleteTenantDialog';
import { useRemoveTenant } from './useRemoveTenant';
import { render, userEvent } from './test-utils';

jest.mock('./useRemoveTenant', () => ({ useRemoveTenant: jest.fn() }));

const tenant = {
    _id: 'id-1',
    name: 'theses-2024',
    description: '',
    author: '',
    username: 'admin',
    password: 'secret',
};

const renderDialog = (isLoading = false) => {
    const removeTenant = jest.fn();
    (useRemoveTenant as jest.Mock).mockReturnValue({
        mutate: removeTenant,
        isLoading,
    });
    render(
        <DeleteTenantDialog
            isOpen
            tenant={tenant}
            onClose={jest.fn()}
            onError={jest.fn()}
        />,
    );
    return removeTenant;
};

const deleteButton = () => screen.getByRole('button', { name: 'Supprimer' });
const nameField = () =>
    screen.getByLabelText(
        "Taper le nom de l'instance pour confirmer la suppression *",
    );

describe('DeleteTenantDialog', () => {
    it('deletes the instance and its database once its name is typed', async () => {
        const removeTenant = renderDialog();

        expect(
            screen.getByRole('dialog', {
                name: "Supprimer l'instance theses-2024",
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByLabelText(
                'Supprimer la base de données correspondante',
            ),
        ).toBeChecked();
        expect(deleteButton()).toBeDisabled();

        await userEvent.type(nameField(), 'theses');
        expect(deleteButton()).toBeDisabled();

        await userEvent.type(nameField(), '-2024');
        await userEvent.click(deleteButton());

        expect(removeTenant).toHaveBeenCalledWith({
            id: 'id-1',
            name: 'theses-2024',
            deleteDatabase: true,
        });
    });

    it('sends nothing more while the deletion runs', async () => {
        const removeTenant = renderDialog(true);

        await userEvent.type(nameField(), 'theses-2024{Enter}');

        expect(deleteButton()).toBeDisabled();
        expect(removeTenant).not.toHaveBeenCalled();
    });

    it('can keep the database', async () => {
        const removeTenant = renderDialog();

        await userEvent.click(
            screen.getByLabelText(
                'Supprimer la base de données correspondante',
            ),
        );
        await userEvent.type(nameField(), 'theses-2024{Enter}');

        expect(removeTenant).toHaveBeenCalledWith(
            expect.objectContaining({ deleteDatabase: false }),
        );
    });
});
