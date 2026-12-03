import {
    Box,
    FormControl,
    FormControlLabel,
    FormLabel,
    Radio,
    RadioGroup,
    Typography,
} from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type PublishStepProps = {
    autoPublish: boolean;
    onAutoPublishChange: (autoPublish: boolean) => void;
};

export const PublishStep = ({
    autoPublish,
    onAutoPublishChange,
}: PublishStepProps) => {
    const { translate } = useTranslate();
    const options = [
        { value: true, key: 'auto' },
        { value: false, key: 'review' },
    ];
    return (
        <FormControl sx={{ mt: 2 }}>
            <FormLabel id="site-wizard-publish-question">
                {translate('site_wizard_publish_question')}
            </FormLabel>
            <RadioGroup
                aria-labelledby="site-wizard-publish-question"
                value={String(autoPublish)}
                onChange={(e) => onAutoPublishChange(e.target.value === 'true')}
            >
                {options.map(({ value, key }) => (
                    <Box key={key} sx={{ mt: 2 }}>
                        <FormControlLabel
                            value={String(value)}
                            control={<Radio />}
                            label={translate(`site_wizard_publish_${key}`)}
                        />
                        <Typography
                            color="text.secondary"
                            sx={{ ml: 4, mt: -0.5 }}
                        >
                            {translate(`site_wizard_publish_${key}_desc`)}
                        </Typography>
                    </Box>
                ))}
            </RadioGroup>
        </FormControl>
    );
};
