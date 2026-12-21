import CheckIcon from '@mui/icons-material/Check';
import LogoutIcon from '@mui/icons-material/Logout';
import { Box, ButtonBase, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type WizardStepperProps = {
    steps: { label: string; summary?: string; optional?: boolean }[];
    current: number;
    onLeave: () => void;
    // goes back to a step done
    onStepClick?: (index: number) => void;
};

const MARK_SIZE = 20;

// the rows of the admin sidebar (Sidebar/Sidebar.tsx)
const rowSx = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 1,
    py: 0.75,
    px: 1.25,
    borderRadius: 1.5,
};

// The steps of the wizard, in the look of the admin sidebar
export const WizardStepper = ({
    steps,
    current,
    onLeave,
    onStepClick,
}: WizardStepperProps) => {
    const { translate } = useTranslate();
    return (
        <Box display="flex" flexDirection="column" gap={0.5}>
            <Typography
                sx={{
                    px: 1.25,
                    lineHeight: '32px',
                    fontSize: 13,
                    fontWeight: 500,
                    color: 'text.secondary',
                }}
            >
                {translate('site_wizard_steps')}
            </Typography>
            <Box
                component="ol"
                sx={{
                    listStyle: 'none',
                    m: 0,
                    p: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.25,
                }}
            >
                {steps.map(({ label, summary, optional }, index) => {
                    const isDone = index < current;
                    const isCurrent = index === current;
                    const isClickable = isDone && !!onStepClick;
                    return (
                        <Box
                            component="li"
                            key={label}
                            aria-current={isCurrent ? 'step' : undefined}
                        >
                            <Box
                                {...(isClickable && {
                                    component: ButtonBase,
                                    onClick: () => onStepClick(index),
                                })}
                                sx={(theme) => ({
                                    ...rowSx,
                                    color: isCurrent
                                        ? 'primary.dark'
                                        : isDone
                                          ? 'text.primary'
                                          : 'text.secondary',
                                    ...(isCurrent && {
                                        backgroundColor: alpha(
                                            theme.palette.primary.main,
                                            theme.palette.action
                                                .selectedOpacity,
                                        ),
                                    }),
                                    ...(isClickable && {
                                        width: '100%',
                                        textAlign: 'left',
                                        // a ButtonBase centres its content
                                        justifyContent: 'flex-start',
                                        '&:hover': {
                                            backgroundColor:
                                                theme.palette.action.hover,
                                        },
                                        '&.Mui-focusVisible': {
                                            outline: `2px solid ${theme.palette.primary.main}`,
                                            outlineOffset: -2,
                                        },
                                    }),
                                })}
                            >
                                <Box
                                    aria-hidden
                                    sx={{
                                        mt: '1px',
                                        width: MARK_SIZE,
                                        height: MARK_SIZE,
                                        flexShrink: 0,
                                        boxSizing: 'border-box',
                                        display: 'grid',
                                        placeItems: 'center',
                                        borderRadius: '50%',
                                        fontSize: 11,
                                        fontWeight: 600,
                                        border: isDone ? 0 : 1.5,
                                        borderColor: isCurrent
                                            ? 'primary.main'
                                            : 'divider',
                                        backgroundColor: isDone
                                            ? 'primary.main'
                                            : 'common.white',
                                        color: isDone
                                            ? 'primary.contrastText'
                                            : 'inherit',
                                    }}
                                >
                                    {isDone ? (
                                        <CheckIcon sx={{ fontSize: 14 }} />
                                    ) : (
                                        index + 1
                                    )}
                                </Box>
                                <Box minWidth={0}>
                                    <Typography
                                        fontSize={16}
                                        fontWeight={isCurrent ? 500 : 400}
                                        color="inherit"
                                    >
                                        {label}
                                    </Typography>
                                    {isCurrent && (
                                        <Typography
                                            fontSize={14}
                                            color="inherit"
                                        >
                                            {translate(
                                                'site_wizard_step_current',
                                            ) +
                                                (optional
                                                    ? ` · ${translate('site_wizard_optional')}`
                                                    : '')}
                                        </Typography>
                                    )}
                                    {isDone && summary && (
                                        <Typography
                                            fontSize={14}
                                            color="text.secondary"
                                            // a long summary (a query URL) stops
                                            // at 5 lines, the whole of it on hover
                                            title={summary}
                                            sx={{
                                                overflowWrap: 'anywhere',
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
                        </Box>
                    );
                })}
            </Box>
            <ButtonBase
                onClick={onLeave}
                sx={(theme) => ({
                    ...rowSx,
                    alignItems: 'center',
                    mt: 1,
                    justifyContent: 'flex-start',
                    fontSize: 16,
                    color: 'text.secondary',
                    '&:hover': { backgroundColor: theme.palette.action.hover },
                })}
            >
                <LogoutIcon sx={{ fontSize: MARK_SIZE }} />
                {translate('site_wizard_leave')}
            </ButtonBase>
        </Box>
    );
};
