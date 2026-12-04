import { Box, Stack, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

type PageHeaderProps = {
    icon: ReactElement;
    title: ReactNode;
    // next to the title, hidden on phones, e.g. "18 lignes · 11 colonnes"
    meta?: ReactNode;
    // pushed to the right
    actions?: ReactNode;
};

// Title of an admin page
export const PageHeader = ({ icon, title, meta, actions }: PageHeaderProps) => (
    <Stack
        direction="row"
        alignItems="baseline"
        flexWrap="wrap"
        columnGap={1}
        rowGap={1}
        sx={{ mb: 1.5 }}
    >
        <Typography
            component="h1"
            sx={{
                fontSize: { xs: 17, md: 20 },
                fontWeight: 600,
                color: 'text.primary',
                overflowWrap: 'anywhere',
                '& > svg': { verticalAlign: '-0.2em', mr: 0.75 },
            }}
        >
            {icon}
            {title}
        </Typography>
        {meta && (
            <Typography
                sx={{
                    fontSize: 12,
                    color: 'text.secondary',
                    display: { xs: 'none', sm: 'block' },
                }}
            >
                {meta}
            </Typography>
        )}
        {actions && (
            <Box
                sx={{
                    ml: 'auto',
                    alignSelf: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 1,
                }}
            >
                {actions}
            </Box>
        )}
    </Stack>
);
