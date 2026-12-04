import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { alpha, Box, Stack } from '@mui/material';
import { Fragment, type ReactNode } from 'react';

type FlowStepProps = {
    icon: ReactNode;
    label: string;
    // the step the page is about
    highlighted?: boolean;
};

const FlowStep = ({ icon, label, highlighted = false }: FlowStepProps) => (
    <Stack
        direction="row"
        alignItems="center"
        gap={0.75}
        sx={{
            px: 1.5,
            py: 0.75,
            borderRadius: 5,
            fontSize: 13,
            whiteSpace: 'nowrap',
            border: 1,
            borderColor: highlighted ? 'primary.main' : 'divider',
            backgroundColor: (theme) =>
                highlighted
                    ? alpha(theme.palette.primary.main, 0.14)
                    : theme.palette.common.white,
            color: highlighted ? 'primary.dark' : 'text.primary',
            fontWeight: highlighted ? 500 : 400,
            '& svg': { fontSize: 18 },
        }}
    >
        {icon}
        {label}
    </Stack>
);

// An icon in a halo, above the steps of what the page does, for an empty state
export const FlowIllustration = ({
    icon,
    steps,
}: {
    icon: ReactNode;
    steps: FlowStepProps[];
}) => (
    <Stack alignItems="center" gap={2} aria-hidden sx={{ mb: 1 }}>
        <Box
            sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                backgroundColor: (theme) =>
                    alpha(theme.palette.primary.main, 0.14),
                color: 'primary.dark',
                boxShadow: (theme) =>
                    `0 0 0 10px ${alpha(theme.palette.primary.main, 0.06)}`,
                '& svg': { fontSize: 32 },
            }}
        >
            {icon}
        </Box>
        <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems="center"
            gap={1}
            sx={{ mt: 1 }}
        >
            {steps.map((step, index) => (
                <Fragment key={step.label}>
                    {index > 0 && (
                        <ArrowForwardIcon
                            sx={{
                                color: 'text.disabled',
                                transform: { xs: 'rotate(90deg)', sm: 'none' },
                            }}
                        />
                    )}
                    <FlowStep {...step} />
                </Fragment>
            ))}
        </Stack>
    </Stack>
);
