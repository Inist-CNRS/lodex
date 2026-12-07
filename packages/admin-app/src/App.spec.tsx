import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AppComponent } from './App';
import { render } from './test-utils';

jest.mock('./api/field', () => ({ clearModel: jest.fn() }));
jest.mock('./Appbar/AppBar', () => ({
    __esModule: true,
    APPBAR_HEIGHT: 56,
    useIsMobile: () => false,
    default: ({ minimal }: { minimal?: boolean }) => (
        <div data-testid="appbar" data-minimal={String(!!minimal)} />
    ),
}));
jest.mock('./Sidebar/Sidebar', () => ({
    Sidebar: () => <nav data-testid="sidebar" />,
}));
jest.mock('./progress/Progress', () => ({ Progress: () => null }));
jest.mock('./siteGeneration/SiteGenerationDialog', () => ({
    SiteGenerationDialog: () => null,
}));

const renderAt = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <AppComponent>content</AppComponent>
        </MemoryRouter>,
        { initialState: { user: { token: 'token', role: 'admin' } } },
    );

describe('<App />', () => {
    it('shows the full app bar and the sidebar', () => {
        renderAt('/data');
        expect(screen.getByTestId('appbar').dataset.minimal).toBe('false');
        expect(screen.getByTestId('sidebar')).toBeInTheDocument();
    });

    it('keeps the site wizard page focused: minimal app bar, no sidebar', () => {
        renderAt('/site-wizard');
        expect(screen.getByTestId('appbar').dataset.minimal).toBe('true');
        expect(screen.queryByTestId('sidebar')).toBeNull();
        expect(screen.getByText('content')).toBeInTheDocument();
    });
});
