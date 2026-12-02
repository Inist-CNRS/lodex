import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Alert } from '@mui/material';
import CelebrationIcon from '@mui/icons-material/Celebration';
import { DEFAULT_TENANT } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { SharedState } from '@lodex/frontend-common/sharedReducers';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';
import type { State } from '../reducers';
import { fromPublication } from '../selectors';

const getStorageKey = () =>
    `lodex-site-ready-notice-${sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT}`;

const isStored = () => {
    try {
        return localStorage.getItem(getStorageKey()) !== null;
    } catch {
        return false;
    }
};

const store = (isShown: boolean) => {
    try {
        if (isShown) {
            localStorage.setItem(getStorageKey(), 'true');
        } else {
            localStorage.removeItem(getStorageKey());
        }
    } catch {
        // without storage, the notice is gone after a reload
    }
};

// the notice talks about the generated site: once the data or the published
// site is cleared (the page reloads then), it must not come back
export const forgetSiteReadyNotice = () => store(false);

// shown from the closing of the popup of a generated site until the admin
// closes it: kept in the local storage, it is still there when the admin
// comes back from the published site
export const useSiteReadyNotice = () => {
    const [isShown, setIsShown] = useState(isStored);
    const show = useCallback(() => {
        store(true);
        setIsShown(true);
    }, []);
    const close = useCallback(() => {
        store(false);
        setIsShown(false);
    }, []);
    return { isShown, show, close };
};

// where to find the site and where to customise it, rather than shortcuts:
// the admin must find the buttons once the notice is closed
export const SiteReadyAlert = ({ onClose }: { onClose: () => void }) => {
    const { translate } = useTranslate();
    const isAdmin = useSelector((state: SharedState) =>
        fromUser.isAdmin(state),
    );
    const isPublicationLoaded = useSelector((state: State) =>
        fromPublication.isInitialized(state),
    );
    const isSiteOnline = useSelector((state: State) =>
        fromPublication.hasPublishedDataset(state),
    );
    // closed for good once signed out, here or before this page loaded (the
    // user comes from the local storage at once): it must not come back at
    // the next sign-in
    useEffect(() => {
        if (!isAdmin) {
            onClose();
        }
    }, [isAdmin, onClose]);
    if (!isAdmin || !isPublicationLoaded) {
        return null;
    }
    return (
        <Alert
            severity="success"
            icon={<CelebrationIcon fontSize="inherit" />}
            onClose={onClose}
            closeText={translate('close')}
            sx={{ mb: 2, alignItems: 'center' }}
        >
            {translate(
                isSiteOnline
                    ? 'site_generation_done_hint'
                    : 'site_generation_configured_hint',
            )}
        </Alert>
    );
};
