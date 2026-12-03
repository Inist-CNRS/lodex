import type { ReactNode } from 'react';
import { Box } from '@mui/material';

type WizardLayoutProps = {
    stepper?: ReactNode;
    aside?: ReactNode;
    children: ReactNode;
};

// the columns follow what is given: a layout without stepper nor aside is
// the content alone. Below md, they stack.
export const WizardLayout = ({
    stepper,
    aside,
    children,
}: WizardLayoutProps) => (
    <Box
        sx={{
            display: 'grid',
            gap: 4,
            p: 5,
            maxWidth: 1280,
            mx: 'auto',
            gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md: [
                    stepper && '220px',
                    'minmax(0, 1fr)',
                    aside && 'minmax(280px, 340px)',
                ]
                    .filter(Boolean)
                    .join(' '),
            },
        }}
    >
        {stepper && <Box component="nav">{stepper}</Box>}
        <Box>{children}</Box>
        {aside && <Box component="aside">{aside}</Box>}
    </Box>
);
