import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { getResourceUri, type AiSearchDocument } from '@lodex/common';

// a resource cited by an answer: its title, its uri, opened in a new tab
// the resource as one prop, never spread: its `ref` field would become the
// React ref of the element
export const CitedResourceLink = ({
    document: { uri, title },
}: {
    document: AiSearchDocument;
}) => (
    <Box
        // the router adds the base of the site
        component={RouterLink}
        to={getResourceUri({ uri }) as string}
        target="_blank"
        rel="noopener noreferrer"
        sx={{
            display: 'block',
            padding: '6px 12px',
            color: 'text.primary',
            textDecoration: 'none',
            overflowWrap: 'anywhere',
            '&:hover, &:focus-visible': {
                bgcolor: 'action.hover',
            },
        }}
    >
        {title && (
            <Typography
                variant="body2"
                component="span"
                sx={{ display: 'block' }}
            >
                {title}
            </Typography>
        )}
        <Typography
            variant="caption"
            component="span"
            color="text.secondary"
            sx={{ display: 'block' }}
        >
            {uri}
        </Typography>
    </Box>
);
