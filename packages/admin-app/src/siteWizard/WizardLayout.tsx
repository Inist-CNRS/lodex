import type { ReactNode } from 'react';
import { Box } from '@mui/material';

import { stackedFieldsSx } from '../ui';

type WizardLayoutProps = {
    stepper?: ReactNode;
    aside?: ReactNode;
    // keeps the aside column, even empty: the content keeps its width from
    // a step to the other
    reservesAside?: boolean;
    // none by default: the steps column stays on the left of the page
    maxWidth?: number;
    children: ReactNode;
};

// the columns follow what is given: a layout without stepper nor aside is
// the content alone. Below md, they stack.
export const WizardLayout = ({
    stepper,
    aside,
    reservesAside = false,
    maxWidth,
    children,
}: WizardLayoutProps) => (
    <Box
        sx={{
            display: 'grid',
            gap: 5,
            py: 5,
            px: 4,
            alignItems: 'start',
            // the page is a flex parent: without a width, the grid shrinks
            width: '100%',
            boxSizing: 'border-box',
            maxWidth,
            mx: 'auto',
            gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                md: [
                    stepper && '220px',
                    'minmax(0, 1fr)',
                    (aside || reservesAside) && 'minmax(280px, 340px)',
                ]
                    .filter(Boolean)
                    .join(' '),
            },
        }}
    >
        {stepper && <Box component="nav">{stepper}</Box>}
        {/* the fields of the admin forms: label above a compact input */}
        <Box sx={stackedFieldsSx}>{children}</Box>
        {aside ? (
            <Box component="aside">{aside}</Box>
        ) : (
            reservesAside && <Box />
        )}
    </Box>
);
