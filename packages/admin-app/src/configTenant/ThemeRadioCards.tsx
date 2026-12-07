import { Box, Chip, Radio, RadioGroup, Typography } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { type AvailableTheme } from './useGetAvailableThemes';

// shown for a theme without palette
const NEUTRAL_PALETTE = {
    primary: '#424242',
    secondary: '#9e9e9e',
    info: '#d0d0d0',
    background: '#fafafa',
};

// a thumbnail of a site in the colors of the theme: a banner and a chart
const ThemePreview = ({ palette }: Pick<AvailableTheme, 'palette'>) => {
    const colors = { ...NEUTRAL_PALETTE, ...palette };
    return (
        <Box
            aria-hidden
            sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                overflow: 'hidden',
                bgcolor: colors.background,
            }}
        >
            <Box sx={{ height: 16, bgcolor: colors.primary }} />
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 0.5,
                    height: 40,
                    px: 1,
                    pb: 1,
                }}
            >
                <Box
                    sx={{ width: 12, height: '60%', bgcolor: colors.primary }}
                />
                <Box
                    sx={{ width: 12, height: '90%', bgcolor: colors.secondary }}
                />
                <Box sx={{ width: 12, height: '40%', bgcolor: colors.info }} />
            </Box>
        </Box>
    );
};

type ThemeRadioCardsProps = {
    themes: AvailableTheme[];
    value: string;
    onChange: (theme: string) => void;
    // the theme tagged as recommended
    recommended?: string;
    // the id of the title of the group
    labelledBy: string;
};

// the themes of the instance as radio buttons, each with a preview
export const ThemeRadioCards = ({
    themes,
    value,
    onChange,
    recommended,
    labelledBy,
}: ThemeRadioCardsProps) => {
    const { translate, locale } = useTranslate();
    return (
        <RadioGroup
            aria-labelledby={labelledBy}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 2,
            }}
        >
            {themes.map((theme) => (
                <Box
                    key={theme.value}
                    component="label"
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        p: 2,
                        border: 2,
                        borderRadius: 2,
                        borderColor:
                            theme.value === value ? 'primary.main' : 'divider',
                        cursor: 'pointer',
                        backgroundColor: 'common.white',
                    }}
                >
                    <ThemePreview palette={theme.palette} />
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Radio value={theme.value} sx={{ ml: -1 }} />
                        <Typography fontSize={14} fontWeight={600}>
                            {theme.name[locale]}
                        </Typography>
                    </Box>
                    <Typography fontSize={13} color="text.secondary">
                        {theme.description[locale]}
                    </Typography>
                    {theme.value === recommended && (
                        <Chip
                            label={translate('site_wizard_theme_recommended')}
                            color="primary"
                            size="small"
                            sx={{ alignSelf: 'flex-start' }}
                        />
                    )}
                </Box>
            ))}
        </RadioGroup>
    );
};
