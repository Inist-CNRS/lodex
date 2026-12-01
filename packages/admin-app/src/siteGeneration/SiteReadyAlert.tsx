import { useEffect, useRef, useState } from 'react';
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

// shown from the closing of the popup of a generated site until the admin
// closes it: kept in the local storage, it is still there when the admin
// comes back from the published site
export const useSiteReadyNotice = () => {
    const [isShown, setIsShown] = useState(
        () => localStorage.getItem(getStorageKey()) !== null,
    );
    const show = () => {
        localStorage.setItem(getStorageKey(), 'true');
        setIsShown(true);
    };
    const close = () => {
        localStorage.removeItem(getStorageKey());
        setIsShown(false);
    };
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
    // closed for good when the admin signs out: it must not come back at the
    // next sign-in
    const wasAdmin = useRef(isAdmin);
    useEffect(() => {
        if (wasAdmin.current && !isAdmin) {
            onClose();
        }
        wasAdmin.current = isAdmin;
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
