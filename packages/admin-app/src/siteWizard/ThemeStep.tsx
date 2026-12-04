import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { StepTitle } from './StepTitle';
import { type AvailableTheme } from '../configTenant/useGetAvailableThemes';
import { getRecommendedTheme } from '../configTenant/recommendedTheme';
import { ThemeRadioCards } from '../configTenant/ThemeRadioCards';

// the theme of a new instance, always installed
const DEFAULT_THEME = 'default';

// the theme applied by the generation until the user picks another one,
// whatever the theme of the model's archive or of the instance. Without the
// list of themes, the recommended theme is sent as is: the server warns when
// it is not installed.
export const getPreselectedTheme = (
    model: CatalogModel | undefined,
    themes: AvailableTheme[] | undefined,
) =>
    (themes ? getRecommendedTheme(model?.theme, themes) : model?.theme) ??
    DEFAULT_THEME;

type ThemeStepProps = {
    model?: CatalogModel;
    themes?: AvailableTheme[];
    isLoading: boolean;
    hasError: boolean;
    theme: string;
    onThemeChange: (theme: string) => void;
};

export const ThemeStep = ({
    model,
    themes = [],
    isLoading,
    hasError,
    theme,
    onThemeChange,
}: ThemeStepProps) => {
    const { translate } = useTranslate();

    return (
        <Box
            component="section"
            display="flex"
            flexDirection="column"
            gap={2}
            alignItems="flex-start"
        >
            <Box display="flex" flexDirection="column" gap={0.5}>
                <StepTitle id="site-wizard-theme-title">
                    {translate('site_wizard_theme_title')}
                </StepTitle>
                <Typography
                    fontSize={13}
                    lineHeight={1.5}
                    color="text.secondary"
                    sx={{ opacity: 0.75 }}
                >
                    {translate('site_wizard_theme_hint')}
                </Typography>
            </Box>
            {isLoading ? (
                <CircularProgress size={24} />
            ) : hasError ? (
                <Alert severity="warning">
                    {translate('site_wizard_themes_error')}
                </Alert>
            ) : (
                <Box sx={{ width: '100%' }}>
                    <ThemeRadioCards
                        themes={themes}
                        value={theme}
                        onChange={onThemeChange}
                        recommended={getRecommendedTheme(model?.theme, themes)}
                        labelledBy="site-wizard-theme-title"
                    />
                </Box>
            )}
        </Box>
    );
};
