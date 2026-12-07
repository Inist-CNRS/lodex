// named mock*, for the mocked wizard below to use it
import { useEffect as mockUseEffect } from 'react';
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
let mockWizardMounts = 0;

jest.mock('../siteGeneration/useSiteGeneration', () => ({
    useSiteGeneration: () => ({ generation: mockGeneration }),
}));

// the page is rendered with the real withInitialData: the stores below are
// initialized, so that it loads nothing by itself
jest.mock('./SiteWizard', () => ({
    SiteWizard: ({
        onLeave,
        reopen,
        onSuccessClose,
        startsOnFirstStep,
    }: {
        onLeave: (reason: string) => void;
        reopen?: { action: string };
        onSuccessClose: () => void;
        startsOnFirstStep: boolean;
    }) => {
        // counts the mounts: a remount loses the files kept by the wizard
        mockUseEffect(() => {
            mockWizardMounts += 1;
        }, []);
        return (
            <div
                data-testid="wizard"
                data-reopen={reopen?.action ?? ''}
                data-starts-on-first-step={String(startsOnFirstStep)}
            >
                <button onClick={() => onLeave('cancelled')}>cancelled</button>
                <button onClick={() => onLeave('dismissed')}>dismissed</button>
                <button onClick={onSuccessClose}>close</button>
            </div>
        );
    },
}));

const emptyInstance = {
    parsing: {
        initialized: true,
        loading: false,
        allowUpload: true,
        totalLoadedLines: 0,
    },
    loaders: { loaded: true, loaders: [{ name: 'csv' }] },
    publication: { initialized: true, loading: false },
    subresource: { initialized: true, loading: false, subresources: [] },
    configTenant: { initialized: true, loading: false },
    fields: { byName: { uri: { name: 'uri' } }, list: ['uri'] },
};

const withData = {
    ...emptyInstance,
    parsing: { ...emptyInstance.parsing, allowUpload: false },
};

const withModelOnly = {
    ...emptyInstance,
    fields: {
        byName: { uri: { name: 'uri' }, title: { name: 'title' } },
        list: ['uri', 'title'],
    },
};

// the stores reload, as on a visit of the page from the app
const reloading = (state: typeof emptyInstance) => ({
    ...state,
    parsing: { ...state.parsing, loading: true },
    publication: { ...state.publication, loading: true },
});

const loadParsingSuccess = (totalLoadedLines: number) => ({
    type: 'LOAD_PARSING_RESULT_SUCCESS',
    payload: { totalLoadedLines },
});

let history: MemoryHistory;
const Probe = () => {
    history = useHistory() as MemoryHistory;
    useLocation();
    return null;
};

const showSiteReadyNotice = jest.fn();
const renderPage = (initialState: object, entry = '/site-wizard') => {
    const store = getStore(initialState);
    // new elements on each call, for the page to render again with the new
    // generation
    const ui = () => (
        <Wrapper store={store}>
            <SiteReadyNoticeContext.Provider value={showSiteReadyNotice}>
                <MemoryRouter initialEntries={[entry]}>
                    <Probe />
                    <SiteWizardPage />
                </MemoryRouter>
            </SiteReadyNoticeContext.Provider>
        </Wrapper>
    );
    const result = render(ui());
    return {
        ...result,
        store,
        rerender: () => result.rerender(ui()),
    };
};

describe('SiteWizardPage', () => {
    beforeEach(() => {
        mockGeneration = null;
        mockWizardMounts = 0;
        showSiteReadyNotice.mockClear();
        forgetSiteWizardClosedForThisLoad();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('goes back to the data page when the instance has data', () => {
        renderPage(withData);
        expect(history.location.pathname).toBe('/data/existing');
        expect(history.length).toBe(1);
    });

    it('stays on the wizard of an instance with a model but no data', () => {
        renderPage(withModelOnly);
        expect(history.location.pathname).toBe('/site-wizard');
        expect(screen.getByTestId('wizard')).toBeInTheDocument();
    });

    it('stays on the wizard while the stores reload, then shows it', () => {
        const { store } = renderPage(reloading(emptyInstance));
        expect(history.location.pathname).toBe('/site-wizard');
        act(() => {
            store.dispatch(loadParsingSuccess(0));
        });
        expect(history.location.pathname).toBe('/site-wizard');
        expect(screen.getByTestId('wizard')).toBeInTheDocument();
    });

    it('goes back to the data page once a reload finds data', () => {
        const { store } = renderPage(reloading(emptyInstance));
        expect(history.location.pathname).toBe('/site-wizard');
        act(() => {
            store.dispatch(loadParsingSuccess(3));
        });
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('does not leave before the parsing is initialized', () => {
        renderPage({
            ...withData,
            parsing: { ...withData.parsing, initialized: false },
        });
        expect(history.location.pathname).toBe('/site-wizard');
    });

    it('does not leave while the publication loads', () => {
        renderPage({
            ...withModelOnly,
            publication: { initialized: true, loading: true },
        });
        expect(history.location.pathname).toBe('/site-wizard');
    });

    it('keeps the wizard mounted when a failed generation stops while the stores reload', () => {
        mockGeneration = { status: 'error' };
        const { store, rerender } = renderPage(emptyInstance);
        expect(mockWizardMounts).toBe(1);
        // the retried import stops the generation, the end of which reloads
        // the stores
        mockGeneration = { status: 'stopped' };
        act(() => {
            store.dispatch({ type: 'LOAD_PARSING_RESULT' });
        });
        rerender();
        act(() => {
            store.dispatch(loadParsingSuccess(0));
        });
        expect(history.location.pathname).toBe('/site-wizard');
        expect(screen.getByTestId('wizard')).toBeInTheDocument();
        expect(mockWizardMounts).toBe(1);
    });

    it('shows a progress bar until the loaders are loaded', () => {
        renderPage({ ...emptyInstance, loaders: { loaders: [] } });
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByTestId('wizard')).not.toBeInTheDocument();
        expect(history.location.pathname).toBe('/site-wizard');
    });

    it('shows a progress bar until the generation is known', () => {
        mockGeneration = undefined;
        const { rerender } = renderPage(withData);
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(screen.queryByTestId('wizard')).not.toBeInTheDocument();
        expect(history.location.pathname).toBe('/site-wizard');
        mockGeneration = { status: 'running' };
        rerender();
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

    it('reads and removes the start from a model, for a reload to restore the draft', () => {
        renderPage(emptyInstance, '/site-wizard?fromModel');
        expect(screen.getByTestId('wizard')).toHaveAttribute(
            'data-starts-on-first-step',
            'true',
        );
        expect(history.location.search).toBe('');
    });
});
