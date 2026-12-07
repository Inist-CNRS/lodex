import { screen } from '@testing-library/react';
import CreateTenantDialog from './CreateTenantDialog';
import { useAddTenant } from './useAddTenant';
import { render, userEvent } from './test-utils';

jest.mock('./useAddTenant', () => ({ useAddTenant: jest.fn() }));

const renderDialog = (isLoading = false) => {
    const createTenant = jest.fn();
    (useAddTenant as jest.Mock).mockReturnValue({
        mutate: createTenant,
        isLoading,
    });
    const handleClose = jest.fn();
    render(
        <CreateTenantDialog
            isOpen
            handleClose={handleClose}
            onError={jest.fn()}
        />,
    );
    return { createTenant, handleClose };
};

const createButton = () => screen.getByRole('button', { name: 'Créer' });

describe('CreateTenantDialog', () => {
    it('creates an instance with a cleaned up name', async () => {
        const { createTenant } = renderDialog();

        expect(
            screen.getByRole('dialog', { name: 'Créer une nouvelle instance' }),
        ).toBeInTheDocument();
        expect(createButton()).toBeDisabled();

        await userEvent.type(screen.getByLabelText('Nom *'), 'Mes Thèses_2024');
        expect(screen.getByLabelText('Nom *')).toHaveValue('mes-theses-2024');
        expect(screen.getByText(/\/instance\/mes-theses-2024/)).toBeVisible();

        await userEvent.type(screen.getByLabelText('Description'), 'Thèses');
        await userEvent.type(screen.getByLabelText('Auteur'), 'Camille');
        await userEvent.click(createButton());

        expect(createTenant).toHaveBeenCalledWith({
            name: 'mes-theses-2024',
            description: 'Thèses',
            author: 'Camille',
        });
    });

    it('sends nothing more while the creation runs', async () => {
        const { createTenant } = renderDialog(true);

        await userEvent.type(screen.getByLabelText('Nom *'), 'tenant-1{Enter}');

        expect(createButton()).toBeDisabled();
        expect(createTenant).not.toHaveBeenCalled();
    });

    it('refuses a forbidden name', async () => {
        const { createTenant } = renderDialog();

        await userEvent.type(screen.getByLabelText('Nom *'), 'admin{Enter}');

        expect(screen.getByLabelText('Nom *')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        expect(screen.getByText(/ne peut pas être nommée/)).toBeVisible();
        expect(createButton()).toBeDisabled();
        expect(createTenant).not.toHaveBeenCalled();
    });

    it('closes on cancel', async () => {
        const { handleClose } = renderDialog();

        await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

        expect(handleClose).toHaveBeenCalled();
    });
});
