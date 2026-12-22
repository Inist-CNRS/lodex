/** @jest-environment node */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import { Provider } from 'react-redux';
import { legacy_createStore as createStore } from 'redux';
import { TestI18N } from '@lodex/frontend-common/i18n/I18NContext';
import { AiSearchPage } from './AiSearchPage';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());

describe('AiSearchPage on the server', () => {
    it('renders without a window nor a localStorage', () => {
        expect(typeof window).toBe('undefined');
        const queryClient = new QueryClient();
        // the export reads the name of the instance from the store
        const store = createStore(() => ({
            fields: { byName: {}, list: [] },
            characteristic: { characteristics: [] },
        }));

        expect(() =>
            renderToString(
                <Provider store={store}>
                    <StaticRouter location="/ai-search">
                        <TestI18N>
                            <QueryClientProvider client={queryClient}>
                                <AiSearchPage />
                            </QueryClientProvider>
                        </TestI18N>
                    </StaticRouter>
                </Provider>,
            ),
        ).not.toThrow();
    });
});
