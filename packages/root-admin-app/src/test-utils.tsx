// the matchers' types (setupTestAfterEnv.ts adds them at runtime)
import '@testing-library/jest-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as rtlRender } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { rootAdminTheme } from '@lodex/common';

// set by the page (index.ejs): the instance names are limited by its length
// @ts-expect-error TS2339
window.__DBNAME__ = 'lodex';

export { default as userEvent } from '@testing-library/user-event';

export const render = (ui: ReactElement) =>
    rtlRender(
        <QueryClientProvider client={new QueryClient()}>
            <ThemeProvider theme={createTheme(rootAdminTheme)}>
                <MemoryRouter>{ui}</MemoryRouter>
            </ThemeProvider>
        </QueryClientProvider>,
    );
