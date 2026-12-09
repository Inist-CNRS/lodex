import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Button } from '@mui/material';
import { DEFAULT_TENANT } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

export const getTenantName = () =>
    sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;

export const getPublishedSiteUrl = () => `/instance/${getTenantName()}`;

// a halo spreads a few times around the button. Without motion, the ring stays.
const HIGHLIGHT_SX = {
    outline: '2px solid',
    outlineColor: 'primary.main',
    animation: 'lodex-published-halo 2s ease-out 3',
    '@keyframes lodex-published-halo': {
        from: { boxShadow: '0 0 0 0 rgba(125, 189, 66, 0.6)' },
        to: { boxShadow: '0 0 0 8px rgba(125, 189, 66, 0)' },
    },
    '@media (prefers-reduced-motion: reduce)': {
        animation: 'none',
    },
};

const GoToPublicationButtonComponent = ({
    isHighlighted = false,
}: {
    // points at the site just generated
    isHighlighted?: boolean;
}) => {
    const { translate } = useTranslate();
    const handleGoToPublication = () => {
        window.location.replace(window.location.origin + getPublishedSiteUrl());
    };

    return (
        <Button
            className="go-published-button"
            // a main action of the admin: in solid green
            variant="contained"
            onClick={handleGoToPublication}
            startIcon={<OpenInNewIcon />}
            sx={{
                whiteSpace: 'nowrap',
                flex: 'none',
                ...(isHighlighted ? HIGHLIGHT_SX : {}),
            }}
        >
            {translate('view_site')}
        </Button>
    );
};

export default GoToPublicationButtonComponent;
