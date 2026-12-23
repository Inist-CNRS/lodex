import { useState, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

import AppliedFacetList from './dataset/AppliedDatasetFacetList';
import DatasetSearchBar from './dataset/DatasetSearchBar';
import DatasetStats from './dataset/DatasetStats';
import FacetList from './facet/FacetList';

// the breakpoint of the facets list and of the search bar
const DESKTOP = '@media (min-width: 992px)';
const MOBILE = '@media (max-width: 991.5px)';

const panelSx = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '20px',
    marginBottom: '24px',
    borderRadius: '12px',
    backgroundColor: 'var(--background-paper)',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 16px rgba(0, 0, 0, 0.06)',
    [DESKTOP]: {
        position: 'sticky',
        top: 16,
        zIndex: 1,
        marginTop: '16px',
        marginBottom: 0,
        // ponytail: room for the bottom menu of the default theme
        maxHeight: 'calc(100vh - 120px)',
        overflowY: 'auto',
        '& .page-facets .facet-item': { padding: '2px 0' },
    },
    // no room taken by the facets while they are folded
    [MOBILE]: { '& .page-facets:not(.page-facets-open)': { display: 'none' } },
    '& .applied-facet-container:empty': { display: 'none' },
    // the search field and the facets button on one row
    '& > .MuiGrid-container': {
        flexWrap: 'nowrap',
        alignItems: 'center',
        gap: '8px',
        width: '100%',
        margin: 0,
    },
    '& > .MuiGrid-container > .MuiGrid-item': {
        padding: 0,
        maxWidth: 'none',
        flexBasis: 'auto',
    },
    '& > .MuiGrid-container > .MuiGrid-item:first-of-type': { flex: 1 },
    // a compact search field, in the radius of the panel
    '& .dataset-searchbar .MuiOutlinedInput-root': {
        borderRadius: '8px',
        backgroundColor: 'var(--background-default)',
        fontSize: '0.9rem',
    },
    '& .dataset-searchbar .MuiOutlinedInput-input': {
        paddingTop: '10px',
        paddingBottom: '10px',
    },
    '& .dataset-searchbar .MuiIcon-root': { marginRight: '8px' },
    '& .stats': {
        // over the inline style of the stats
        height: 'auto !important',
        lineHeight: '1.4 !important',
        fontWeight: 'normal !important',
        fontSize: '0.8rem',
        color: 'var(--neutral-dark-light)',
    },
    '& .applied-facet-container > div': { margin: 0 },
    // the facets fill the panel: no minimum width, no inner scroll
    '& .page-facets': {
        minWidth: 0,
        maxHeight: 'none',
        marginLeft: '-8px',
        marginRight: '-8px',
    },
    '& .page-facets-open .facet-item': { padding: '2px 0' },
    '& .page-facets .facet-item .MuiListItemText-root': { margin: 0 },
    '& .page-facets .facet-item .MuiListItemText-primary > div > .MuiGrid-container':
        {
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'nowrap',
            gap: '8px',
            padding: '6px 8px',
            borderRadius: '8px',
            fontSize: '0.95rem',
            fontWeight: 500,
            color: 'var(--text-main)',
            transition: 'background-color 150ms ease-out',
        },
    '& .page-facets .facet-item .MuiSvgIcon-root': {
        display: 'block',
        color: 'var(--neutral-dark-light)',
    },
};

/** The search bar above the facets, beside the content of the page they filter */
export const PageSearchAndFacets = ({
    title = 'page_filters_title',
    children,
}: {
    /** translation key of the title of the panel */
    title?: string;
    children: ReactNode;
}) => {
    const { translate } = useTranslate();
    const [showFacets, setShowFacets] = useState(false);

    return (
        <Box
            className="page-search-and-facets"
            sx={{
                [DESKTOP]: {
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 3fr)',
                    gap: '32px',
                    alignItems: 'start',
                },
            }}
        >
            <Box
                component="aside"
                className="page-filters"
                aria-labelledby="page-filters-title"
                sx={panelSx}
            >
                <Typography
                    id="page-filters-title"
                    component="h2"
                    sx={{ fontSize: '1rem', fontWeight: 600 }}
                >
                    {translate(title)}
                </Typography>
                <DatasetSearchBar
                    // @ts-expect-error TS2322
                    onToggleFacets={() => setShowFacets(!showFacets)}
                />
                <DatasetStats />
                <AppliedFacetList />
                <FacetList
                    className={`page-facets${showFacets ? ' page-facets-open' : ''}`}
                    page="dataset"
                    open={showFacets}
                />
            </Box>
            <Box sx={{ minWidth: 0, [DESKTOP]: { paddingTop: '16px' } }}>
                {children}
            </Box>
        </Box>
    );
};
