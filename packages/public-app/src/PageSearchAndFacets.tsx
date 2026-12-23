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
    '& :is(.dataset-searchbar, .search-searchbar) .MuiOutlinedInput-root': {
        borderRadius: '8px',
        backgroundColor: 'var(--background-default)',
        fontSize: '0.9rem',
    },
    '& :is(.dataset-searchbar, .search-searchbar) .MuiOutlinedInput-input': {
        paddingTop: '10px',
        paddingBottom: '10px',
    },
    '& :is(.dataset-searchbar, .search-searchbar) .MuiIcon-root': {
        marginRight: '8px',
    },
    '& .stats': {
        // over the inline style of the stats
        height: 'auto !important',
        lineHeight: '1.4 !important',
        fontWeight: 'normal !important',
        fontSize: '0.8rem',
        // --neutral-dark-light is almost white in some themes (istex)
        color: 'text.secondary',
    },
    '& .applied-facet-container > div': { margin: 0 },
    // the facets fill the panel: no minimum width, no inner scroll
    // !important: the themes style .facets-list for the former wide list
    // (istex: min-width 370px, padding, background, borders between the facets)
    // ul.MuiList-root: over the specificity of the themes' ul.MuiList-root.facets-list
    '& ul.MuiList-root.page-facets': {
        minWidth: '0 !important',
        maxHeight: 'none',
        marginLeft: '-8px',
        marginRight: '-8px',
        padding: '0 !important',
        backgroundColor: 'transparent',
        borderRadius: 0,
    },
    '& ul.MuiList-root.page-facets > li': {
        borderBottom: 'none',
        backgroundColor: 'transparent',
    },
    '& .page-facets .facet-value-list': {
        // over the inline padding of the values
        padding: '4px 8px 8px !important',
        backgroundColor: 'transparent !important',
    },
    '& .page-facets .facet-value-list :is(.MuiTypography-root, input)': {
        fontSize: '0.875rem !important',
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
            fontSize: '0.95rem !important',
            fontWeight: 500,
            color: 'var(--text-main)',
            transition: 'background-color 150ms ease-out',
        },
    // the chevron of the facet, not the checkboxes of its values
    '& .page-facets .facet-item .MuiListItemText-primary > div > .MuiGrid-container .MuiSvgIcon-root':
        {
            display: 'block',
            color: 'var(--neutral-dark-light)',
        },
};

/** The search bar, the stats and the facets of the dataset */
const DatasetFilters = () => {
    const [showFacets, setShowFacets] = useState(false);

    return (
        <>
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
        </>
    );
};

/** The search bar above the facets, beside the content of the page they filter */
export const PageSearchAndFacets = ({
    title = 'page_filters_title',
    filters = <DatasetFilters />,
    children,
}: {
    /** translation key of the title of the panel */
    title?: string;
    /** the content of the panel, under its title */
    filters?: ReactNode;
    children: ReactNode;
}) => {
    const { translate } = useTranslate();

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
                    // !important: over the headings of the themes (#content h2)
                    sx={{
                        fontSize: '1rem !important',
                        lineHeight: '1.4 !important',
                        fontWeight: 600,
                        margin: '0 !important',
                        padding: '0 !important',
                    }}
                >
                    {translate(title)}
                </Typography>
                {filters}
            </Box>
            <Box sx={{ minWidth: 0, [DESKTOP]: { paddingTop: '16px' } }}>
                {children}
            </Box>
        </Box>
    );
};
