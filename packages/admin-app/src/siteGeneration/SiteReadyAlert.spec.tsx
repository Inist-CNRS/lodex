import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { logout } from '@lodex/frontend-common/user/reducer';
import { getStore, Wrapper } from '../test-utils';
import {
    forgetSiteReadyNotice,
    SiteReadyAlert,
    useSiteReadyNotice,
} from './SiteReadyAlert';

const ADMIN = { token: 'token', role: 'admin' };
const PUBLISHED = {
    initialized: true,
    loading: false,
    fields: [],
    published: true,
};

const renderAlert = (initialState: object, onClose = jest.fn()) =>
    render(
        <Wrapper store={getStore(initialState)}>
            <SiteReadyAlert onClose={onClose} />
        </Wrapper>,
    );

describe('SiteReadyAlert', () => {
    // the store keeps the user of the previous test in the local storage
    beforeEach(() => localStorage.clear());

    it('tells where to find and customise the published site, without shortcuts', async () => {
        const onClose = jest.fn();
        renderAlert({ user: ADMIN, publication: PUBLISHED }, onClose);
        expect(
            screen.getByText('site_generation_done_hint'),
        ).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'close' }));
        expect(onClose).toHaveBeenCalled();
    });

    it('tells how to publish a site not online', () => {
        renderAlert({
            user: ADMIN,
            publication: { ...PUBLISHED, published: false },
        });
        expect(
            screen.getByText('site_generation_configured_hint'),
        ).toBeInTheDocument();
    });

    it('waits for the publication to load', () => {
        renderAlert({
            user: ADMIN,
            publication: { ...PUBLISHED, initialized: false, published: false },
        });
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('closes for good when the page loads signed out', () => {
        const onClose = jest.fn();
        renderAlert(
            { user: { token: null, role: null }, publication: PUBLISHED },
            onClose,
        );
        expect(screen.queryByRole('alert')).toBeNull();
        expect(onClose).toHaveBeenCalled();
    });

    it('closes for good when the admin signs out, not to come back at the next sign-in', () => {
        const onClose = jest.fn();
        const store = getStore({ user: ADMIN, publication: PUBLISHED });
        render(
            <Wrapper store={store}>
                <SiteReadyAlert onClose={onClose} />
            </Wrapper>,
        );
        expect(onClose).not.toHaveBeenCalled();
        act(() => {
            store.dispatch(logout());
        });
        expect(onClose).toHaveBeenCalled();
    });
});

describe('useSiteReadyNotice', () => {
    beforeEach(() => {
        localStorage.clear();
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
    });

    it('stays shown after a reload until closed, per tenant', () => {
        const { result } = renderHook(() => useSiteReadyNotice());
        expect(result.current.isShown).toBe(false);
        act(() => result.current.show());
        expect(result.current.isShown).toBe(true);
        // back from the published site
        expect(
            renderHook(() => useSiteReadyNotice()).result.current.isShown,
        ).toBe(true);
        sessionStorage.setItem('lodex-tenant', 'other-tenant');
        expect(
            renderHook(() => useSiteReadyNotice()).result.current.isShown,
        ).toBe(false);
        sessionStorage.setItem('lodex-tenant', 'my-tenant');
        act(() => result.current.close());
        expect(result.current.isShown).toBe(false);
        expect(
            renderHook(() => useSiteReadyNotice()).result.current.isShown,
        ).toBe(false);
    });

    it('is gone after the reload that follows a clear of the data', () => {
        const { result } = renderHook(() => useSiteReadyNotice());
        act(() => result.current.show());
        forgetSiteReadyNotice();
        expect(
            renderHook(() => useSiteReadyNotice()).result.current.isShown,
        ).toBe(false);
    });

    it('still shows when the storage is denied or full', () => {
        const fail = () => {
            throw new Error('denied');
        };
        const getItem = jest
            .spyOn(Storage.prototype, 'getItem')
            .mockImplementation(fail);
        const setItem = jest
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(fail);
        try {
            const { result } = renderHook(() => useSiteReadyNotice());
            expect(result.current.isShown).toBe(false);
            act(() => result.current.show());
            expect(result.current.isShown).toBe(true);
        } finally {
            getItem.mockRestore();
            setItem.mockRestore();
        }
    });
});
