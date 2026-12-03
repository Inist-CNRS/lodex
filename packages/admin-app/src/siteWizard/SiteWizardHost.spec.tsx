import { useContext } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, useHistory } from 'react-router-dom';
import type { MemoryHistory } from 'history';
import { getStore, Wrapper } from '../test-utils';
import { SiteWizardContext } from './SiteWizardContext';
import { SiteWizardHost } from './SiteWizardHost';
import {
    closeSiteWizardForThisLoad,
    forgetSiteWizardClosedForThisLoad,
} from './wizardDismissal';

// undefined: the generation query has not answered yet
let mockGeneration: { status: string; phase?: string } | null | undefined;

jest.mock('../siteGeneration/useSiteGeneration', () => ({
    useSiteGeneration: () => ({ generation: mockGeneration }),
}));

const OpenButton = () => {
    const { openWizard } = useContext(SiteWizardContext);
    return <button onClick={openWizard}>open wizard</button>;
};

let history: MemoryHistory;
const HistoryProbe = () => {
    history = useHistory() as MemoryHistory;
    return null;
};

const emptyInstance = {
    parsing: {
        initialized: true,
        loading: false,
        allowUpload: true,
        totalLoadedLines: 0,
    },
    loaders: { loaders: [{ name: 'csv' }] },
    publication: { initialized: true, loading: false },
    // the default field of an empty instance
    fields: { byName: { uri: { name: 'uri' } }, list: ['uri'] },
};

const withModel = {
    ...emptyInstance,
    fields: {
        byName: { uri: { name: 'uri' }, title: { name: 'title' } },
        list: ['uri', 'title'],
    },
};

const renderHost = (
    active = true,
    initialState: Record<string, unknown> = emptyInstance,
) => {
    const store = getStore(initialState);
    const ui = () => (
        <Wrapper store={store}>
            <MemoryRouter initialEntries={['/data/existing']}>
                <HistoryProbe />
                <SiteWizardHost active={active}>
                    <OpenButton />
                </SiteWizardHost>
                <Route path="/site-wizard">
                    <div>wizard page</div>
                </Route>
            </MemoryRouter>
        </Wrapper>
    );
    const { rerender } = render(ui());
    // a change of the generation, as the polling would bring it
    const changeGeneration = (generation: typeof mockGeneration) => {
        mockGeneration = generation;
        rerender(ui());
    };
    return { changeGeneration };
};

const isOnWizardPage = () => history.location.pathname === '/site-wizard';

describe('SiteWizardHost', () => {
    beforeEach(() => {
        mockGeneration = null;
        forgetSiteWizardClosedForThisLoad();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('redirects an empty instance to the wizard page', () => {
        renderHost();
        expect(isOnWizardPage()).toBe(true);
    });

    it('does not redirect once dismissed', () => {
        localStorage.setItem('lodex-site-wizard-dismissed-default', 'true');
        renderHost();
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('does not redirect once closed for this load', () => {
        closeSiteWizardForThisLoad();
        renderHost();
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('does not redirect before the generation is known', () => {
        mockGeneration = undefined;
        renderHost();
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('redirects once the generation is known and none is active', () => {
        mockGeneration = undefined;
        const { changeGeneration } = renderHost();
        changeGeneration(null);
        expect(isOnWizardPage()).toBe(true);
    });

    it.each(['running', 'error', 'stopping'])(
        'does not redirect while a generation is %s',
        (status) => {
            // a reload during the data import: the instance is still empty
            mockGeneration = { status, phase: 'data' };
            renderHost();
            expect(history.location.pathname).toBe('/data/existing');
        },
    );

    it('does not redirect once the generation it waited for is done', () => {
        mockGeneration = { status: 'running', phase: 'data' };
        const { changeGeneration } = renderHost();
        // the instance is reloaded after the end: until then, it looks empty
        changeGeneration({ status: 'done', phase: 'launch' });
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('redirects once the generation it waited for is stopped', () => {
        mockGeneration = { status: 'stopping', phase: 'data' };
        const { changeGeneration } = renderHost();
        changeGeneration({ status: 'stopped', phase: 'data' });
        expect(isOnWizardPage()).toBe(true);
    });

    it('does not redirect outside the data screen', () => {
        renderHost(false);
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('does not redirect an instance with a model', () => {
        renderHost(true, withModel);
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('does not redirect before the loaders are loaded', () => {
        renderHost(true, { ...emptyInstance, loaders: { loaders: [] } });
        expect(history.location.pathname).toBe('/data/existing');
    });

    it('openWizard goes to the wizard page and forgets a close for this load', async () => {
        closeSiteWizardForThisLoad();
        renderHost(true, withModel);
        await userEvent.click(screen.getByText('open wizard'));
        expect(isOnWizardPage()).toBe(true);
        // the data screen sends an empty instance back to the wizard again
        act(() => history.push('/data/existing'));
        expect(history.location.pathname).toBe('/data/existing');
    });
});
