import { screen, within } from '@testing-library/react';
import Tenants from './Tenants';
import { useTenants } from './useTenants';
import { render, userEvent } from './test-utils';

jest.mock('./useTenants', () => ({ useTenants: jest.fn() }));

const tenants = [
    {
        _id: '1',
        name: 'default',
        description: 'Instance par défaut',
        author: 'Administrateur',
        username: 'admin',
        password: 'secret',
        dataset: 0,
        published: false,
        totalSize: 300000,
    },
    {
        _id: '2',
        name: 'theses-2024',
        description: 'Thèses soutenues en 2024',
        author: 'Camille',
        username: 'admin',
        password: 'secret',
        dataset: 12408,
        published: true,
        totalSize: 212000000,
    },
];

const renderTenants = (data: Record<string, unknown>[] = tenants) => {
    (useTenants as jest.Mock).mockReturnValue({
        data,
        isLoading: false,
        isError: false,
    });
    render(<Tenants handleLogout={jest.fn()} />);
};

describe('Tenants', () => {
    it('lists the instances with links to their admin and site', () => {
        renderTenants();

        expect(
            screen.getByRole('heading', { name: 'Instances' }),
        ).toBeInTheDocument();
        expect(screen.getByText('2 instances · 1 publiée')).toBeVisible();
        expect(
            screen.getByRole('link', { name: "Ouvrir l'admin de theses-2024" }),
        ).toHaveAttribute(
            'href',
            expect.stringMatching(/\/instance\/theses-2024\/admin$/),
        );
        expect(
            screen.getByRole('link', { name: 'Voir le site de theses-2024' }),
        ).toHaveAttribute(
            'href',
            expect.stringMatching(/\/instance\/theses-2024$/),
        );
        expect(screen.getByText('12 408')).toBeVisible();
        expect(screen.getByText('Publiée')).toBeVisible();
    });

    it('cannot delete the default instance', () => {
        renderTenants();

        expect(
            screen.getByRole('button', { name: 'Supprimer theses-2024' }),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Supprimer default' }),
        ).not.toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Modifier default' }),
        ).toBeInTheDocument();
    });

    it('filters the instances by name, description or author', async () => {
        renderTenants();

        await userEvent.type(
            screen.getByRole('textbox', { name: 'Filtrer les instances' }),
            'these',
        );

        const grid = screen.getByRole('grid');
        expect(
            within(grid).getByText('Thèses soutenues en 2024'),
        ).toBeVisible();
        expect(
            within(grid).queryByText('Instance par défaut'),
        ).not.toBeInTheDocument();
    });

    it('does not match the missing description or author', async () => {
        renderTenants([
            { ...tenants[1], description: undefined, author: null },
        ]);

        await userEvent.type(
            screen.getByRole('textbox', { name: 'Filtrer les instances' }),
            'undefined',
        );

        expect(
            screen.queryByRole('link', {
                name: "Ouvrir l'admin de theses-2024",
            }),
        ).not.toBeInTheDocument();
    });

    it('names the admin links for screen readers', () => {
        renderTenants();

        expect(
            screen.getByRole('link', { name: "Ouvrir l'admin de theses-2024" }),
        ).toHaveAttribute('aria-label', "Ouvrir l'admin de theses-2024");
    });

    it('opens the creation dialog', async () => {
        renderTenants();

        await userEvent.click(
            screen.getByRole('button', { name: 'Nouvelle instance' }),
        );

        expect(
            screen.getByRole('dialog', { name: 'Créer une nouvelle instance' }),
        ).toBeInTheDocument();
    });
});
