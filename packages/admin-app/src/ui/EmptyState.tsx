import { Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type EmptyStateProps = {
    illustration: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
};

// Shown instead of an empty list, to invite to create the first item
export const EmptyState = ({
    illustration,
    title,
    description,
    action,
}: EmptyStateProps) => (
    <Stack
        alignItems="center"
        textAlign="center"
        gap={1.5}
        sx={{
            px: 2,
            py: { xs: 4, sm: 7 },
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            backgroundColor: 'background.default',
        }}
    >
        {illustration}
        <Typography component="h2" sx={{ fontSize: 17, fontWeight: 600 }}>
            {title}
        </Typography>
        <Typography
            sx={{ fontSize: 14, color: 'text.secondary', maxWidth: 480 }}
        >
            {description}
        </Typography>
        {action}
    </Stack>
);
