import { useId } from 'react';
import { Box, Radio, RadioGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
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
    const questionId = useId();
    const options = [
        { value: true, key: 'auto' },
        { value: false, key: 'review' },
    ];
    return (
        <Box display="flex" flexDirection="column" gap={3}>
            <Typography
                id={questionId}
                color="text.secondary"
                fontSize={16}
                lineHeight={1.55}
                maxWidth={600}
            >
                {translate('site_wizard_publish_question')}
            </Typography>
            <RadioGroup
                aria-labelledby={questionId}
                value={String(autoPublish)}
                onChange={(e) => onAutoPublishChange(e.target.value === 'true')}
                sx={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}
            >
                {options.map(({ value, key }) => {
                    const isSelected = value === autoPublish;
                    const titleId = `${questionId}-${key}`;
                    const descriptionId = `${titleId}-description`;
                    return (
                        // a label: a click anywhere on the card picks it
                        <Box
                            component="label"
                            key={key}
                            sx={(theme) => ({
                                cursor: 'pointer',
                                flex: '1 1 260px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 1,
                                p: isSelected ? '19px' : '20px',
                                borderRadius: `${theme.shape.borderRadius * 2}px`,
                                border: isSelected ? 2 : 1,
                                borderColor: isSelected
                                    ? 'primary.main'
                                    : 'divider',
                                backgroundColor: isSelected
                                    ? alpha(theme.palette.primary.main, 0.1)
                                    : 'background.paper',
                            })}
                        >
                            <Box display="flex" alignItems="center" ml={-0.75}>
                                <Radio
                                    size="small"
                                    value={String(value)}
                                    inputProps={{
                                        'aria-labelledby': titleId,
                                        'aria-describedby': descriptionId,
                                    }}
                                />
                                <Typography
                                    id={titleId}
                                    fontSize={16}
                                    fontWeight={600}
                                >
                                    {translate(`site_wizard_publish_${key}`)}
                                </Typography>
                            </Box>
                            <Typography
                                id={descriptionId}
                                color="text.secondary"
                                fontSize={16}
                                lineHeight={1.55}
                            >
                                {translate(`site_wizard_publish_${key}_desc`)}
                            </Typography>
                        </Box>
                    );
                })}
            </RadioGroup>
        </Box>
    );
};
