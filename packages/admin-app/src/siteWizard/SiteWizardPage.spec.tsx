import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, useHistory, useLocation } from 'react-router-dom';
import type { MemoryHistory } from 'history';
import { getStore, Wrapper } from '../test-utils';
import { SiteReadyNoticeContext } from '../siteGeneration/SiteReadyNoticeContext';
import { SiteWizardPage } from './SiteWizardPage';
import {
    forgetSiteWizardClosedForThisLoad,
    isSiteWizardClosedForThisLoad,
    isSiteWizardDismissed,
} from './wizardDismissal';

let mockGeneration: { status: string } | null | undefined;

jest.mock('../siteGeneration/useSiteGeneration', () => ({
    useSiteGeneration: () => ({ generation: mockGeneration }),
}));

// the loads are dispatched, not served: the state below is already loaded
jest.mock('../withInitialData', () => ({
    __esModule: true,
    default: (Component: unknown) => Component,
}));

jest.mock('./SiteWizard', () => ({
    SiteWizard: ({
        onLeave,
        reopen,
        onSuccessClose,
    }: {
        onLeave: (reason: string) => void;
        reopen?: { action: string };
        onSuccessClose: () => void;
    }) => (
        <div data-testid="wizard" data-reopen={reopen?.action ?? ''}>
            <button onClick={() => onLeave('cancelled')}>cancelled</button>
            <button onClick={() => onLeave('dismissed')}>dismissed</button>
            <button onClick={onSuccessClose}>close</button>
        </div>
    ),
}));

const emptyInstance = {
    parsing: {
        initialized: true,
        loading: false,
        allowUpload: true,
        totalLoadedLines: 0,
    },
    loaders: { loaders: [{ name: 'csv' }] },
    publication: { initialized: true, loading: false },
    fields: { byName: { uri: { name: 'uri' } }, list: ['uri'] },
};

const withData = {
    ...emptyInstance,
    parsing: { ...emptyInstance.parsing, allowUpload: false },
};

let history: MemoryHistory;
const Probe = () => {
    history = useHistory() as MemoryHistory;
    useLocation();
    return null;
};

const showSiteReadyNotice = jest.fn();
const renderPage = (initialState: object, entry = '/site-wizard') => {
    const ui = (
        <Wrapper store={getStore(initialState)}>
            <SiteReadyNoticeContext.Provider value={showSiteReadyNotice}>
                <MemoryRouter initialEntries={[entry]}>
                    <Probe />
                    <SiteWizardPage />
                </MemoryRouter>
            </SiteReadyNoticeContext.Provider>
        </Wrapper>
    );
    const result = render(ui);
    return { ...result, rerender: () => result.rerender(ui) };
};

describe('SiteWizardPage', () => {
    beforeEach(() => {
        mockGeneration = null;
        showSiteReadyNotice.mockClear();
        forgetSiteWizardClosedForThisLoad();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('goes back to the data page when the instance is not empty', () => {
        renderPage(withData);
        expect(history.location.pathname).toBe('/data/existing');
        expect(history.length).toBe(1);
    });

    it('does not go back to the data page before the loaders are loaded', () => {
        renderPage({ ...emptyInstance, loaders: { loaders: [] } });
        expect(history.location.pathname).toBe('/site-wizard');
        expect(screen.getByTestId('wizard')).toBeInTheDocument();
    });

    it('stays on the wizard while a generation is shown', () => {
        mockGeneration = { status: 'running' };
        renderPage(withData);
        expect(screen.getByTestId('wizard')).toBeInTheDocument();
    });

    it('stays on the generated site, then tells it is ready and goes to the data page once closed', () => {
        mockGeneration = { status: 'running' };
        const { rerender } = renderPage(withData);
        mockGeneration = { status: 'done' };
        rerender();
        expect(history.location.pathname).toBe('/site-wizard');
        expect(showSiteReadyNotice).not.toHaveBeenCalled();
        act(() => screen.getByText('close').click());
        expect(showSiteReadyNotice).toHaveBeenCalled();
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('goes back to the data page for a generation already done', () => {
        mockGeneration = { status: 'done' };
        renderPage(withData);
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('leaving with cancelled closes for this load and goes to the data page', () => {
        renderPage(emptyInstance);
        act(() => screen.getByText('cancelled').click());
        expect(isSiteWizardClosedForThisLoad()).toBe(true);
        expect(isSiteWizardDismissed()).toBe(false);
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('leaving with dismissed remembers the dismissal and goes to the data page', () => {
        renderPage(emptyInstance);
        act(() => screen.getByText('dismissed').click());
        expect(isSiteWizardDismissed()).toBe(true);
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('reads and removes the reopen request', () => {
        renderPage(emptyInstance, '/site-wizard?reopenSiteWizard=retryImport');
        expect(screen.getByTestId('wizard')).toHaveAttribute(
            'data-reopen',
            'retryImport',
        );
        expect(history.location.search).toBe('');
    });
});
