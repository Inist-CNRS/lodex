import { Box, FormControlLabel, Switch, Typography } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { choiceLabelSx } from './ModelStep';

type AiSearchStepProps = {
    aiSearch: boolean;
    onAiSearchChange: (aiSearch: boolean) => void;
};

export const AiSearchStep = ({
    aiSearch,
    onAiSearchChange,
}: AiSearchStepProps) => {
    const { translate } = useTranslate();
    return (
        <Box display="flex" flexDirection="column" gap={2}>
            <FormControlLabel
                control={
                    <Switch
                        checked={aiSearch}
                        onChange={(_, checked) => onAiSearchChange(checked)}
                    />
                }
                label={translate('site_wizard_ai_search_switch')}
                sx={choiceLabelSx}
            />
            <Typography
                color="text.secondary"
                fontSize={16}
                lineHeight={1.55}
                maxWidth={600}
            >
                {translate('site_wizard_ai_search_help')}
            </Typography>
        </Box>
    );
};
