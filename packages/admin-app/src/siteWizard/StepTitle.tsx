import type { ReactNode } from 'react';
import { Typography } from '@mui/material';

// the title of a section of a wizard step
export const StepTitle = ({ children }: { children: ReactNode }) => (
    <Typography
        variant="h2"
        fontSize={16}
        fontWeight={500}
        color="text.primary"
    >
        {children}
    </Typography>
);
