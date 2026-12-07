import { Box, LinearProgress, Typography } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// the title and the subtitle, laid out as the header of the site wizard it
// follows. The wizard page adds a progress bar (0 to 100), the popup of a
// data add does not: its steps show their progress themselves.
export const SiteGenerationHeader = ({
    title = 'site_generation_title',
    subtitle = 'site_generation_subtitle',
    progress,
}: {
    // translation keys
    title?: string;
    subtitle?: string;
    progress?: number;
}) => {
    const { translate } = useTranslate();
    const isPage = progress !== undefined;
    return (
        <Box
            mb={isPage ? 3.5 : 2}
            display="flex"
            flexDirection="column"
            gap={isPage ? 1.25 : 0}
        >
            <Typography
                id="site-generation-title"
                variant="h1"
                fontSize={24}
                lineHeight={isPage ? 1.334 : undefined}
                fontWeight={isPage ? 400 : 700}
                color="text.primary"
            >
                {translate(title)}
            </Typography>
            <Typography
                color="text.secondary"
                fontSize={isPage ? 16 : undefined}
            >
                {translate(subtitle)}
            </Typography>
            {isPage && (
                <LinearProgress
                    variant="determinate"
                    value={progress}
                    aria-labelledby="site-generation-title"
                    sx={{
                        mt: 2.25,
                        height: 8,
                        borderRadius: 1,
                        bgcolor: 'divider',
                    }}
                />
            )}
        </Box>
    );
};
