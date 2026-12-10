import { Box, type SxProps } from '@mui/material';

// The subtitle and the two details of a resource card, with the look of the
// details of a search result. The class names (`<classPrefix>-subtitle`,
// `-details`, `-detail1`, `-detail2`) are stable hooks for the themes.

const textSx = { fontSize: 'smaller', color: '#555' };

export const ResourceSubtitle = ({
    classPrefix,
    subtitle,
    sx,
}: {
    classPrefix: string;
    subtitle?: string;
    // e.g. the lines it is clamped to
    sx?: SxProps;
}) =>
    subtitle ? (
        <Box
            className={`${classPrefix}-subtitle`}
            title={subtitle}
            sx={{ ...textSx, ...sx }}
        >
            {subtitle}
        </Box>
    ) : null;

export const ResourceDetails = ({
    classPrefix,
    detail1,
    detail2,
    detailSx,
}: {
    classPrefix: string;
    detail1?: string;
    detail2?: string;
    // e.g. the lines they are clamped to
    detailSx?: SxProps;
}) => {
    const details = Object.entries({ detail1, detail2 }).filter(
        ([, value]) => value,
    );
    if (!details.length) {
        return null;
    }
    return (
        <Box
            className={`${classPrefix}-details`}
            sx={{ ...textSx, display: 'flex', marginTop: '0.5em' }}
        >
            {details.map(([key, value]) => (
                <Box
                    key={key}
                    className={`${classPrefix}-${key}`}
                    title={value}
                    sx={{ flex: '1 0 0', paddingRight: '1rem', ...detailSx }}
                >
                    {value}
                </Box>
            ))}
        </Box>
    );
};
