import { useState } from 'react';
import AddBoxIcon from '@mui/icons-material/AddBox';
import FileCopyIcon from '@mui/icons-material/FileCopy';
import { Box, Button, IconButton, TextField, Tooltip } from '@mui/material';
import {
    DataGrid,
    GridToolbarColumnsButton,
    GridToolbarContainer,
    GridToolbarDensitySelector,
    GridToolbarFilterButton,
} from '@mui/x-data-grid';
import { Link, useHistory } from 'react-router-dom';
import { slugify, type Page } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useDuplicatePage, useGetPages } from './usePages';

const PageListToolbar = () => (
    <GridToolbarContainer>
        {/*
         // @ts-expect-error TS2739 */}
        <GridToolbarColumnsButton />
        {/*
         // @ts-expect-error TS2739 */}
        <GridToolbarFilterButton />
        {/*
         // @ts-expect-error TS2739 */}
        <GridToolbarDensitySelector />
    </GridToolbarContainer>
);

export const PageList = () => {
    const { translate } = useTranslate();
    const history = useHistory();
    const { data: pages = [], isLoading } = useGetPages();
    const duplicatePage = useDuplicatePage();
    const [search, setSearch] = useState('');

    // slugified: the search ignores the case and the accents
    const searched = slugify(search);
    const rows = pages.filter(
        ({ name, slug }) =>
            slugify(name).includes(searched) || slug.includes(searched),
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                }}
            >
                <TextField
                    id="page-search"
                    type="search"
                    size="small"
                    label={translate('page_search')}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <Button
                    variant="contained"
                    component={Link}
                    to="/display/pages/add"
                    startIcon={<AddBoxIcon />}
                >
                    {translate('new_page')}
                </Button>
            </Box>
            <DataGrid<Page>
                columns={[
                    {
                        field: 'name',
                        headerName: translate('page_name'),
                        flex: 1,
                    },
                    {
                        field: 'slug',
                        headerName: translate('page_slug'),
                        flex: 1,
                        valueGetter: ({ row }) => `/${row.slug}`,
                    },
                    {
                        field: 'visible',
                        headerName: translate('page_visible'),
                        type: 'boolean',
                        width: 120,
                    },
                    {
                        field: 'actions',
                        headerName: '',
                        width: 60,
                        sortable: false,
                        filterable: false,
                        renderCell: ({ row }) => (
                            <Tooltip title={translate('page_duplicate')}>
                                <IconButton
                                    aria-label={`${translate('page_duplicate')} ${row.name}`}
                                    color="primary"
                                    size="small"
                                    disabled={duplicatePage.isLoading}
                                    onClick={(event) => {
                                        // not the click on the row, which opens the page
                                        event.stopPropagation();
                                        duplicatePage.mutate(row);
                                    }}
                                >
                                    <FileCopyIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        ),
                    },
                ]}
                rows={rows}
                getRowId={({ _id }) => _id}
                loading={isLoading}
                autoHeight
                disableSelectionOnClick
                onRowClick={({ row }) =>
                    history.push(`/display/pages/${row._id}`)
                }
                components={{ Toolbar: PageListToolbar }}
                sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
            />
        </Box>
    );
};
