import type { ReactNode } from 'react';
import { Box } from '@mui/material';

import { APPBAR_HEIGHT } from '../ui/layout';
import { SIDEBAR_WIDTH } from '../Sidebar/Sidebar';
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
}: WizardLayoutProps) => {
    const columns = (
        <Box
            sx={{
                display: 'grid',
                gap: 5,
                py: { xs: 3, md: 5 },
                px: { xs: 2, md: 4 },
                alignItems: 'start',
                // the page is a flex parent: without a width, the grid shrinks
                width: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
                maxWidth,
                mx: 'auto',
                gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    md: [
                        'minmax(0, 1fr)',
                        (aside || reservesAside) && 'minmax(280px, 340px)',
                    ]
                        .filter(Boolean)
                        .join(' '),
                },
            }}
        >
            {/* the fields of the admin forms: label above a compact input */}
            <Box sx={stackedFieldsSx}>{children}</Box>
            {aside ? (
                <Box component="aside">{aside}</Box>
            ) : (
                reservesAside && <Box />
            )}
        </Box>
    );

    if (!stepper) {
        return columns;
    }

    // the steps in a panel like the admin sidebar: a left column sticking
    // below the top bar, on top of the page below md
    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                flex: 1,
            }}
        >
            <Box
                component="nav"
                sx={(theme) => ({
                    flex: 'none',
                    boxSizing: 'border-box',
                    p: 0.75,
                    backgroundColor: 'background.default',
                    // a responsive border resets its color: both are spelled
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    [theme.breakpoints.up('md')]: {
                        borderBottom: 0,
                        borderRight: `1px solid ${theme.palette.divider}`,
                        width: SIDEBAR_WIDTH,
                        position: 'sticky',
                        top: APPBAR_HEIGHT,
                        alignSelf: 'flex-start',
                        height: `calc(100vh - ${APPBAR_HEIGHT}px)`,
                        overflowY: 'auto',
                    },
                })}
            >
                {stepper}
            </Box>
            {columns}
        </Box>
    );
};
