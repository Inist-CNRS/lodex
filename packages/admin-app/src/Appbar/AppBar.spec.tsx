import { fireEvent, screen } from '@testing-library/react';
import { render } from '../test-utils';
import AppBar from './AppBar';

jest.mock(
    './JobProgress',
    () =>
        function JobProgress() {
            return null;
        },
);
jest.mock(
    './Menu',
    () =>
        function Menu() {
            return <button>open_menu</button>;
        },
);
jest.mock('../api/field', () => ({}));

const admin = { user: { token: 'token', role: 'admin' } };

describe('AppBar', () => {
    it('goes back to the dataset and offers to publish', () => {
        render(<AppBar />, { initialState: admin });
        expect(
            screen.getByRole('link', { name: 'back_to_dataset' }),
        ).toHaveAttribute('href', '/data/existing');
        expect(screen.getByText('site_not_published')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'publish' })).toBeDisabled();
        expect(screen.queryByRole('button', { name: 'view_site' })).toBeNull();
    });

    it('links to the published site', () => {
        render(<AppBar />, {
            initialState: { ...admin, publication: { published: true } },
        });
        expect(screen.getByText('site_published')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'view_site' }),
        ).toBeInTheDocument();
    });

    it('moves the sections and the publication to a drawer on phones', () => {
        const { matchMedia } = window;
        window.matchMedia = ((query: string) => ({
            matches: true,
            media: query,
            addListener: jest.fn(),
            removeListener: jest.fn(),
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
        })) as unknown as typeof window.matchMedia;
        try {
            render(<AppBar />, { initialState: admin });
            expect(
                screen.queryByRole('button', { name: 'publish' }),
            ).toBeNull();

            fireEvent.click(
                screen.getByRole('button', { name: 'open_navigation' }),
            );
            expect(
                screen.getByRole('button', { name: 'publish' }),
            ).toBeInTheDocument();
            expect(
                screen.getByRole('navigation', { name: 'sections' }),
            ).toBeInTheDocument();
        } finally {
            window.matchMedia = matchMedia;
        }
    });

    it('minimal keeps the link to the published site', () => {
        render(<AppBar minimal />, {
            initialState: { ...admin, publication: { published: true } },
        });
        expect(
            screen.getByRole('button', { name: 'view_site' }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'publish' })).toBeNull();
    });

    it('shows the instance, without controls, when signed out', () => {
        // the store restores the user of the earlier tests from the storage
        localStorage.clear();
        sessionStorage.clear();
        sessionStorage.setItem('lodex-tenant', 'my-instance');
        render(<AppBar />);
        expect(screen.getByText('my-instance')).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByText('site_not_published')).toBeNull();
        sessionStorage.removeItem('lodex-tenant');
    });

    it('shows only the logo when minimal', () => {
        render(<AppBar minimal />, { initialState: admin });
        expect(
            screen.getByRole('link', { name: 'back_to_dataset' }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.queryByText('site_not_published')).toBeNull();
    });
});
