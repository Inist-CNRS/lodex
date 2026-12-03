import { Box, TextField, Typography } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { StepTitle } from './StepTitle';
import { ThemeStep } from './ThemeStep';

type PersonalizationStepProps = {
    siteName: string;
    onSiteNameChange: (siteName: string) => void;
    siteDescription: string;
    onSiteDescriptionChange: (siteDescription: string) => void;
    themeStepProps: Parameters<typeof ThemeStep>[0];
};

export const PersonalizationStep = ({
    siteName,
    onSiteNameChange,
    siteDescription,
    onSiteDescriptionChange,
    themeStepProps,
}: PersonalizationStepProps) => {
    const { translate } = useTranslate();
    return (
        <Box>
            <Typography color="text.secondary">
                {translate('site_wizard_personalization_intro')}
            </Typography>
            <Box maxWidth={600}>
                <StepTitle>
                    {translate('site_wizard_site_info_section')}
                </StepTitle>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                    {translate('site_wizard_site_info_home')}
                </Typography>
                <TextField
                    fullWidth
                    label={translate('site_wizard_site_name')}
                    value={siteName}
                    onChange={(e) => onSiteNameChange(e.target.value)}
                    sx={{ mt: 3 }}
                />
                <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    label={translate('site_wizard_site_description')}
                    value={siteDescription}
                    onChange={(e) => onSiteDescriptionChange(e.target.value)}
                    sx={{ mt: 2 }}
                />
            </Box>
            <ThemeStep {...themeStepProps} />
        </Box>
    );
};
