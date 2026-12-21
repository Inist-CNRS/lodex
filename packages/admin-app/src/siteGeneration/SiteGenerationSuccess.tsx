import { Alert, Box, Button, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import DashboardIcon from '@mui/icons-material/Dashboard';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PublishIcon from '@mui/icons-material/Publish';
import TableChartIcon from '@mui/icons-material/TableChart';
import type { SxProps, Theme } from '@mui/material/styles';
import type { SiteGenerationView } from '@lodex/common';
import { ErrorWithDetail } from '@lodex/frontend-common/components/ErrorWithDetail';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getPublishedSiteUrl } from '../Appbar/GoToPublicationButton';
import { asideCardSx } from '../siteWizard/ModelDetails';
import { Fireworks } from './Fireworks';

// the site is done but its AI search is not: how to get it back
export const AiSearchFailureAlert = ({
    kind,
    failure,
    sx,
}: {
    kind?: SiteGenerationView['kind'];
    failure: NonNullable<SiteGenerationView['aiSearchFailure']>;
    sx?: SxProps<Theme>;
}) => {
    const { translate } = useTranslate();
    return (
        <Alert severity="warning" sx={sx}>
            <ErrorWithDetail
                message={translate(
                    kind === 'addData'
                        ? 'site_generation_ai_search_disabled'
                        : 'site_generation_ai_search_failed',
                    { name: failure.precomputedName },
                )}
                detail={failure.message}
            />
        </Alert>
    );
};

// the last screen of the wizard page: the site is generated, and how to go on
export const SiteGenerationSuccess = ({
    isPublished,
    kind,
    aiSearchFailure,
    onClose,
}: {
    isPublished: boolean;
    kind?: SiteGenerationView['kind'];
    aiSearchFailure?: SiteGenerationView['aiSearchFailure'];
    onClose: () => void;
}) => {
    const { translate } = useTranslate();
    const tips = [
        isPublished
            ? { icon: <OpenInNewIcon />, key: 'site_wizard_success_view' }
            : { icon: <PublishIcon />, key: 'site_wizard_success_publish' },
        // the icons of the app bar and of the sidebar sections
        { icon: <DashboardIcon />, key: 'site_wizard_success_display' },
        { icon: <TableChartIcon />, key: 'site_wizard_success_data' },
    ];
    return (
        <Box display="flex" flexDirection="column" gap={3.5}>
            <Box
                aria-hidden
                sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    display: 'grid',
                    placeItems: 'center',
                }}
            >
                <CheckIcon sx={{ fontSize: 36 }} />
            </Box>
            <Box display="flex" flexDirection="column" gap={1.25}>
                <Typography
                    id="site-generation-title"
                    variant="h1"
                    fontSize={32}
                    lineHeight={1.2}
                    fontWeight={600}
                    color="text.primary"
                >
                    {translate(
                        isPublished
                            ? 'site_generation_done_title'
                            : 'site_generation_configured_title',
                    )}
                </Typography>
                <Typography
                    color="text.secondary"
                    fontSize={18}
                    lineHeight={1.5}
                >
                    {translate(
                        isPublished
                            ? 'site_generation_done_subtitle'
                            : 'site_generation_configured_subtitle',
                    )}
                </Typography>
            </Box>
            {aiSearchFailure && (
                <AiSearchFailureAlert kind={kind} failure={aiSearchFailure} />
            )}
            <Box component="section" sx={asideCardSx}>
                <Typography variant="h2" fontSize={18} fontWeight={600}>
                    {translate('site_wizard_success_next_title')}
                </Typography>
                <Box
                    component="ul"
                    sx={{
                        m: 0,
                        p: 0,
                        listStyle: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                    }}
                >
                    {tips.map(({ icon, key }) => (
                        <Box
                            component="li"
                            key={key}
                            display="flex"
                            gap={1.5}
                            alignItems="center"
                        >
                            <Box
                                aria-hidden
                                sx={{
                                    flexShrink: 0,
                                    display: 'flex',
                                    color: 'primary.main',
                                }}
                            >
                                {icon}
                            </Box>
                            <Typography fontSize={16} lineHeight={1.5}>
                                {translate(key)}
                            </Typography>
                        </Box>
                    ))}
                </Box>
            </Box>
            <Box display="flex" flexWrap="wrap" gap={1.5}>
                {isPublished && (
                    <Button
                        component="a"
                        href={getPublishedSiteUrl()}
                        // the admin stays open behind the site
                        target="_blank"
                        rel="noopener"
                        variant="contained"
                        onClick={onClose}
                        startIcon={<OpenInNewIcon />}
                        sx={{ minHeight: 48, px: 3 }}
                    >
                        {translate('site_generation_view_site')}
                    </Button>
                )}
                <Button
                    variant={isPublished ? 'outlined' : 'contained'}
                    onClick={onClose}
                    sx={{ minHeight: 48, px: 3 }}
                >
                    {translate('site_wizard_success_admin')}
                </Button>
            </Box>
            <Fireworks />
        </Box>
    );
};
