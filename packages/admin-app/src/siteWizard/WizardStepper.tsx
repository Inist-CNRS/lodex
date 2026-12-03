import { Box, Button, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type WizardStepperProps = {
    steps: { label: string; summary?: string; optional?: boolean }[];
    current: number;
    onLeave: () => void;
};

const MARK_SIZE = 28;

export const WizardStepper = ({
    steps,
    current,
    onLeave,
}: WizardStepperProps) => {
    const { translate } = useTranslate();
    return (
        <Box display="flex" flexDirection="column" gap={3}>
            <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {steps.map(({ label, summary, optional }, index) => {
                    const isDone = index < current;
                    const isCurrent = index === current;
                    return (
                        <Box
                            component="li"
                            key={label}
                            aria-current={isCurrent ? 'step' : undefined}
                            display="flex"
                            gap={1.5}
                            mb={2.5}
                        >
                            <Box
                                aria-hidden
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                flexShrink={0}
                                width={MARK_SIZE}
                                height={MARK_SIZE}
                                borderRadius="50%"
                                border={1}
                                borderColor={
                                    isDone || isCurrent
                                        ? 'primary.main'
                                        : 'divider'
                                }
                                bgcolor={isDone ? 'primary.main' : undefined}
                                color={
                                    isDone
                                        ? 'primary.contrastText'
                                        : isCurrent
                                          ? 'primary.main'
                                          : 'text.secondary'
                                }
                                fontSize={14}
                            >
                                {isDone ? (
                                    <CheckIcon fontSize="inherit" />
                                ) : (
                                    index + 1
                                )}
                            </Box>
                            <Box minWidth={0}>
                                <Typography
                                    fontWeight={isCurrent ? 700 : 400}
                                    color={
                                        isCurrent || isDone
                                            ? 'text.primary'
                                            : 'text.secondary'
                                    }
                                >
                                    {label}
                                </Typography>
                                {isCurrent && (
                                    <Typography variant="body2" color="primary">
                                        {translate('site_wizard_step_current') +
                                            (optional
                                                ? ` · ${translate('site_wizard_optional')}`
                                                : '')}
                                    </Typography>
                                )}
                                {isDone && summary && (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{ overflowWrap: 'anywhere' }}
                                    >
                                        {summary}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    );
                })}
            </Box>
            <Button
                color="inherit"
                onClick={onLeave}
                sx={{ alignSelf: 'start' }}
            >
                {translate('site_wizard_leave')}
            </Button>
        </Box>
    );
};
