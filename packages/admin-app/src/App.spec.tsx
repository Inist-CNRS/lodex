import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AppComponent } from './App';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { getStore } from './test-utils';

jest.mock('./api/field', () => ({
    clearModel: jest.fn(),
}));
jest.mock('./Appbar/AppBar', () => ({
    __esModule: true,
    default: ({ minimal }: { minimal?: boolean }) => (
        <div data-testid="appbar" data-minimal={String(!!minimal)} />
    ),
}));
jest.mock('./Sidebar/Sidebar', () => ({
    __esModule: true,
    default: () => null,
}));
jest.mock('./progress/Progress', () => ({ Progress: () => null }));
jest.mock('./siteGeneration/SiteGenerationDialog', () => ({
    SiteGenerationDialog: () => null,
}));

const renderAt = (path: string) => {
    const { container, getByTestId } = render(
        <MemoryRouter initialEntries={[path]}>
            <QueryClientProvider client={new QueryClient()}>
                <Provider store={getStore()}>
                    <TestI18N>
                        <ThemeProvider theme={createTheme()}>
                            <AppComponent>content</AppComponent>
                        </ThemeProvider>
                    </TestI18N>
                </Provider>
            </QueryClientProvider>
        </MemoryRouter>,
    );
    return {
        body: container.querySelector('.body') as HTMLElement,
        getByTestId,
    };
};

describe('<App />', () => {
    it('renders an AppBar', () => {
        expect(renderAt('/data').getByTestId('appbar')).toBeTruthy();
    });

    it('on /site-wizard has no sidebar padding', () => {
        const { body, getByTestId } = renderAt('/site-wizard');

        expect(body.style.padding).toBe('64px 0px 0px');
        expect(body.style.padding).not.toBe('75px 20px 0px 20px');
        expect(body.style.background).not.toBe('white');
        expect(getByTestId('appbar').dataset.minimal).toBe('true');
    });

    it('elsewhere keeps the padding', () => {
        const { body } = renderAt('/data');

        expect(body.style.padding).toBe('75px 20px 0px 20px');
    });
});
