import { Box, Link, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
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
        <Box display="flex" flexDirection="column" gap={2}>
            <Box
                component="ol"
                sx={{
                    listStyle: 'none',
                    m: 0,
                    p: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.5,
                }}
            >
                {steps.map(({ label, summary, optional }, index) => {
                    const isDone = index < current;
                    const isCurrent = index === current;
                    return (
                        <Box
                            component="li"
                            key={label}
                            aria-current={isCurrent ? 'step' : undefined}
                            sx={(theme) => ({
                                display: 'flex',
                                gap: 1.5,
                                py: 1.25,
                                px: 1.5,
                                borderRadius: `${theme.shape.borderRadius}px`,
                                ...(isCurrent && {
                                    backgroundColor: alpha(
                                        theme.palette.primary.main,
                                        0.1,
                                    ),
                                }),
                            })}
                        >
                            <Box
                                aria-hidden
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                flexShrink={0}
                                boxSizing="border-box"
                                width={MARK_SIZE}
                                height={MARK_SIZE}
                                borderRadius="50%"
                                border={isCurrent ? 2 : 1}
                                borderColor={
                                    isDone || isCurrent
                                        ? 'primary.main'
                                        : 'divider'
                                }
                                bgcolor={
                                    isDone
                                        ? 'primary.main'
                                        : isCurrent
                                          ? 'background.paper'
                                          : undefined
                                }
                                color={
                                    isDone
                                        ? 'primary.contrastText'
                                        : isCurrent
                                          ? 'text.primary'
                                          : 'text.secondary'
                                }
                                fontSize={13}
                                fontWeight={isCurrent ? 700 : 400}
                                sx={{
                                    opacity: isDone || isCurrent ? 1 : 0.75,
                                    ...(!isDone &&
                                        !isCurrent && {
                                            borderColor: 'rgba(0,0,0,0.23)',
                                        }),
                                }}
                            >
                                {isDone ? (
                                    <CheckIcon fontSize="inherit" />
                                ) : (
                                    index + 1
                                )}
                            </Box>
                            <Box
                                minWidth={0}
                                display="flex"
                                flexDirection="column"
                                gap={0.25}
                                pt={isCurrent ? 0 : 0.5}
                            >
                                <Typography
                                    fontSize={15}
                                    fontWeight={
                                        isCurrent ? 700 : isDone ? 500 : 400
                                    }
                                    sx={{
                                        opacity: isCurrent || isDone ? 1 : 0.75,
                                    }}
                                    color={
                                        isCurrent || isDone
                                            ? 'text.primary'
                                            : 'text.secondary'
                                    }
                                >
                                    {label}
                                </Typography>
                                {isCurrent && (
                                    <Typography
                                        fontSize={13}
                                        color="text.primary"
                                    >
                                        {translate('site_wizard_step_current') +
                                            (optional
                                                ? ` · ${translate('site_wizard_optional')}`
                                                : '')}
                                    </Typography>
                                )}
                                {isDone && summary && (
                                    <Typography
                                        fontSize={13}
                                        color="text.secondary"
                                        // a long summary (a query URL) stops
                                        // at 5 lines, the whole of it on hover
                                        title={summary}
                                        sx={{
                                            overflowWrap: 'anywhere',
                                            opacity: 0.75,
                                            display: '-webkit-box',
                                            WebkitBoxOrient: 'vertical',
                                            WebkitLineClamp: 5,
                                            overflow: 'hidden',
                                        }}
                                    >
                                        {summary}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    );
                })}
            </Box>
            <Link
                component="button"
                type="button"
                onClick={onLeave}
                sx={{
                    alignSelf: 'start',
                    minHeight: 44,
                    px: 1.5,
                    fontSize: 14,
                }}
            >
                {translate('site_wizard_leave')}
            </Link>
        </Box>
    );
};
