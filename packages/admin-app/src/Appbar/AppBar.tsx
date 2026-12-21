import MenuIcon from '@mui/icons-material/Menu';
import {
    Box,
    Chip,
    CircularProgress,
    IconButton,
    Link as MuiLink,
    Stack,
    Typography,
    useMediaQuery,
    type Theme,
} from '@mui/material';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromFields, fromUser } from '@lodex/frontend-common/sharedSelectors';
import PublicationButton from '../publish/PublicationButton';
import ValidationButton from '../publish/ValidationButton';
import { MissingResourceTitleButton } from '../publish/MissingResourceTitleButton';
import { fromPublication } from '../selectors';
import { MobileNavigation } from '../Sidebar/Sidebar';
import GoToPublicationButton, { getTenantName } from './GoToPublicationButton';
import JobProgress from './JobProgress';
import Menu from './Menu';
import { APPBAR_HEIGHT } from '../ui/layout';

export { APPBAR_HEIGHT };

export const useIsMobile = () =>
    useMediaQuery((theme: Theme) => theme.breakpoints.down('md'));

const Logo = () => {
    const { translate } = useTranslate();
    return (
        <MuiLink
            component={Link}
            to="/data/existing"
            title={translate('back_to_dataset')}
            underline="none"
            sx={{
                fontWeight: 500,
                fontSize: 17,
                letterSpacing: '.04em',
                color: 'primary.main',
                '&:hover': { opacity: 0.8 },
            }}
        >
            LODEX
        </MuiLink>
    );
};

const PublicationStatus = () => {
    const { translate } = useTranslate();
    const isPublished = useSelector(fromPublication.hasPublishedDataset);
    return (
        <Chip
            size="small"
            label={translate(
                isPublished ? 'site_published' : 'site_not_published',
            )}
            icon={
                <Box
                    component="span"
                    sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        backgroundColor: 'currentColor',
                    }}
                />
            }
            sx={{
                height: 22,
                fontSize: 13,
                pl: 0.5,
                color: isPublished ? 'success.dark' : 'text.secondary',
                backgroundColor: isPublished
                    ? 'rgba(125, 189, 66, .14)'
                    : 'action.hover',
                '& .MuiChip-icon': { color: 'inherit' },
            }}
        />
    );
};

const TenantName = () => (
    <Typography noWrap sx={{ fontSize: 14, color: 'text.primary' }}>
        {getTenantName()}
    </Typography>
);

interface AppBarProps {
    // points at the site just generated
    isPublishedSiteHighlighted?: boolean;
    // the site wizard page is a focused flow: the logo and the link to the
    // published site
    minimal?: boolean;
}

// Top bar: logo, instance, job progress, publication and the "⋮" menu. On small
// screens, the sections and the publication move to a drawer
const AppBar = ({
    isPublishedSiteHighlighted = false,
    minimal = false,
}: AppBarProps) => {
    const { translate } = useTranslate();
    const isMobile = useIsMobile();
    const [isNavigationOpen, setIsNavigationOpen] = useState(false);
    const isLoading = useSelector(
        (state: { loading?: boolean }) => state.loading,
    );
    const isAdmin = useSelector(fromUser.isAdmin);
    const hasPublishedDataset = useSelector(
        fromPublication.hasPublishedDataset,
    );
    const hasInvalidFields =
        useSelector(fromFields.getInvalidFields).length > 0;

    const goToSite = hasPublishedDataset && (
        <GoToPublicationButton isHighlighted={isPublishedSiteHighlighted} />
    );

    // the site wizard page only shows the logo and the link to the site
    const showControls = isAdmin && !minimal;

    return (
        <Box
            component="header"
            className="appbar"
            sx={{
                position: 'sticky',
                top: 0,
                zIndex: 'appBar',
                height: APPBAR_HEIGHT,
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 1.25,
                px: { xs: 1, md: 2 },
                backgroundColor: 'common.white',
                borderBottom: 1,
                borderColor: 'divider',
            }}
        >
            {showControls && isMobile && (
                <IconButton
                    onClick={() => setIsNavigationOpen(true)}
                    aria-label={translate('open_navigation')}
                    aria-expanded={isNavigationOpen}
                >
                    <MenuIcon />
                </IconButton>
            )}
            <Logo />
            {/* signed out: the instance being signed in to */}
            {(!isAdmin || (showControls && !isMobile)) && (
                <>
                    <Box component="span" sx={{ color: 'divider' }}>
                        /
                    </Box>
                    <TenantName />
                </>
            )}
            {showControls && !isMobile && <PublicationStatus />}
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ ml: 'auto', minWidth: 0 }}
            >
                {isLoading && (
                    <CircularProgress
                        size={20}
                        thickness={4}
                        aria-label={translate('loading')}
                    />
                )}
                {/* the site wizard keeps the link to the published site */}
                {isAdmin && minimal && goToSite}
                {showControls && (
                    <>
                        <JobProgress />
                        {hasInvalidFields && <ValidationButton />}
                        <MissingResourceTitleButton />
                        {!isMobile && (
                            <>
                                {goToSite}
                                <PublicationButton />
                            </>
                        )}
                        <Menu />
                    </>
                )}
            </Stack>
            {showControls && isMobile && (
                <MobileNavigation
                    open={isNavigationOpen}
                    onClose={() => setIsNavigationOpen(false)}
                    header={
                        <Stack gap={0.5} alignItems="flex-start">
                            <Stack direction="row" gap={1} alignItems="center">
                                <Logo />
                                <TenantName />
                            </Stack>
                            <PublicationStatus />
                        </Stack>
                    }
                    footer={
                        <>
                            {goToSite}
                            <PublicationButton />
                        </>
                    }
                />
            )}
        </Box>
    );
};

export default AppBar;
