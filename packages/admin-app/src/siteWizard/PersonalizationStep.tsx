import { useId, type ReactNode } from 'react';
import { Box, OutlinedInput, Typography } from '@mui/material';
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

// the label above its input
const Field = ({
    label,
    children,
}: {
    label: string;
    children: (id: string) => ReactNode;
}) => {
    const id = useId();
    return (
        <Box display="flex" flexDirection="column" gap={0.75}>
            <Typography
                component="label"
                htmlFor={id}
                fontSize={14}
                fontWeight={500}
            >
                {label}
            </Typography>
            {children(id)}
        </Box>
    );
};

const inputSx = { backgroundColor: 'background.paper' };

export const PersonalizationStep = ({
    siteName,
    onSiteNameChange,
    siteDescription,
    onSiteDescriptionChange,
    themeStepProps,
}: PersonalizationStepProps) => {
    const { translate } = useTranslate();
    return (
        <Box display="flex" flexDirection="column" gap={3}>
            <Typography
                color="text.secondary"
                fontSize={16}
                lineHeight={1.55}
                maxWidth={600}
                sx={{ opacity: 0.75 }}
            >
                {translate('site_wizard_personalization_intro')}
            </Typography>
            <Box
                component="section"
                display="flex"
                flexDirection="column"
                gap={2}
            >
                <StepTitle>
                    {translate('site_wizard_site_info_section')}
                </StepTitle>
                <Box
                    display="flex"
                    flexDirection="column"
                    gap={2}
                    maxWidth={600}
                >
                    <Field label={translate('site_wizard_site_name')}>
                        {(id) => (
                            <OutlinedInput
                                id={id}
                                value={siteName}
                                onChange={(e) =>
                                    onSiteNameChange(e.target.value)
                                }
                                sx={{ ...inputSx, height: 48 }}
                            />
                        )}
                    </Field>
                    <Field label={translate('site_wizard_site_description')}>
                        {(id) => (
                            <OutlinedInput
                                id={id}
                                multiline
                                minRows={3}
                                value={siteDescription}
                                onChange={(e) =>
                                    onSiteDescriptionChange(e.target.value)
                                }
                                sx={inputSx}
                            />
                        )}
                    </Field>
                </Box>
                <Typography
                    fontSize={13}
                    color="text.secondary"
                    sx={{ opacity: 0.75 }}
                >
                    {translate('site_wizard_site_info_home')}
                </Typography>
            </Box>
            <ThemeStep {...themeStepProps} />
        </Box>
    );
};
