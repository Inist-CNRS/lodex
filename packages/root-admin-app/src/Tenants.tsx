import { useMemo, useState } from 'react';
import { ToastContainer } from 'react-toastify';
// @ts-expect-error TS2882
import 'react-toastify/dist/ReactToastify.css';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PublicIcon from '@mui/icons-material/Public';
import SearchIcon from '@mui/icons-material/Search';
import { deburr } from 'lodash';

import { getHost } from '@lodex/common';
import CreateTenantDialog from './CreateTenantDialog';
import DeleteTenantDialog from './DeleteTenantDialog';
import UpdateTenantDialog from './UpdateTenantDialog';
import {
    DataGrid,
    GridToolbarColumnsButton,
    GridToolbarContainer,
    GridToolbarDensitySelector,
    GridToolbarFilterButton,
    type GridColDef,
} from '@mui/x-data-grid';
import {
    Alert,
    Box,
    Button,
    Chip,
    IconButton,
    InputAdornment,
    Link,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { sizeConverter } from './rootAdminUtils';
import type { Tenant } from './types';
import { useTenants } from './useTenants';

const baseUrl = getHost();

const numberFormatter = new Intl.NumberFormat('fr-FR');

const plural = (count: number, word: string) =>
    `${count} ${word}${count > 1 ? 's' : ''}`;

const normalize = (value?: string) => deburr(value ?? '').toLowerCase();

// The toolbar of the admin data grids (admin-app/src/ui/DataGridToolbar.tsx)
const Toolbar = () => (
    <GridToolbarContainer style={{ flexWrap: 'wrap', gap: 4, padding: 6 }}>
        <Tooltip title="Colonnes">
            {/*
             // @ts-expect-error TS2741 */}
            <GridToolbarColumnsButton />
        </Tooltip>
        {/*
         // @ts-expect-error TS2739 */}
        <GridToolbarFilterButton
            componentsProps={{ button: { sx: { height: 28 } } }}
        />
        <Tooltip title="Densité">
            {/*
             // @ts-expect-error TS2741 */}
            <GridToolbarDensitySelector />
        </Tooltip>
    </GridToolbarContainer>
);

type TenantsProps = {
    handleLogout(): void;
};

const Tenants = ({ handleLogout }: TenantsProps) => {
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [tenantToDelete, setTenantToDelete] = useState<null | Tenant>(null);
    const [tenantToUpdate, setTenantToUpdate] = useState<Tenant | null>(null);
    const [search, setSearch] = useState('');
    const [pageSize, setPageSize] = useState(25);

    const {
        data: tenants = [],
        isLoading,
        isError,
        error,
    } = useTenants(handleLogout);

    const rows = useMemo(() => {
        const query = normalize(search.trim());
        return tenants.filter(
            (tenant) =>
                !query ||
                normalize(
                    // a missing description is not the word "undefined"
                    [tenant.name, tenant.description, tenant.author]
                        .filter(Boolean)
                        .join(' '),
                ).includes(query),
        );
    }, [tenants, search]);

    const columns: GridColDef<Tenant>[] = [
        { field: '_id', headerName: 'ID', width: 220 },
        {
            field: 'name',
            headerName: 'Nom',
            flex: 1,
            minWidth: 160,
            renderCell: ({ row }) => (
                <Link
                    href={`${baseUrl}/instance/${row.name}/admin`}
                    target="_blank"
                    rel="noopener"
                    title={`Ouvrir l'admin de ${row.name}`}
                    // the name alone says nothing of the new tab
                    aria-label={`Ouvrir l'admin de ${row.name}`}
                    underline="hover"
                    sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.5,
                        minWidth: 0,
                        fontWeight: 500,
                        color: 'primary.dark',
                    }}
                >
                    <Box
                        component="span"
                        sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {row.name}
                    </Box>
                    <OpenInNewIcon
                        sx={{ fontSize: 14, color: 'text.secondary' }}
                    />
                </Link>
            ),
        },
        {
            field: 'description',
            headerName: 'Description',
            flex: 2,
            minWidth: 180,
            valueFormatter: ({ value }) => value || '-',
            renderCell: ({ value }) => (
                <Box
                    component="span"
                    title={value}
                    sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {value || '-'}
                </Box>
            ),
        },
        {
            field: 'author',
            headerName: 'Auteur',
            flex: 1,
            minWidth: 120,
            valueFormatter: ({ value }) => value || '-',
        },
        {
            field: 'createdAt',
            headerName: 'Créée le',
            type: 'date',
            width: 140,
            valueGetter: ({ value }) => (value ? new Date(value) : null),
            valueFormatter: ({ value }) =>
                value
                    ? (value as Date).toLocaleDateString('fr-FR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                      })
                    : '-',
        },
        {
            field: 'dataset',
            headerName: 'Données',
            type: 'number',
            width: 100,
            valueFormatter: ({ value }) =>
                value == null ? '-' : numberFormatter.format(value as number),
        },
        {
            field: 'published',
            headerName: 'Publication',
            type: 'boolean',
            width: 120,
            align: 'left',
            headerAlign: 'left',
            renderCell: ({ value }) =>
                value ? (
                    <Chip
                        label="Publiée"
                        size="small"
                        sx={{
                            color: 'primary.dark',
                            backgroundColor: (theme) =>
                                alpha(theme.palette.primary.main, 0.13),
                        }}
                    />
                ) : (
                    <Chip label="Non publiée" size="small" />
                ),
        },
        {
            field: 'totalSize',
            headerName: 'Taille',
            type: 'number',
            width: 110,
            valueFormatter: ({ value }) => sizeConverter(value),
        },
        {
            field: 'actions',
            headerName: '',
            width: 120,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            align: 'right',
            renderCell: ({ row }) => (
                <Stack direction="row" gap={0.25}>
                    <IconButton
                        size="small"
                        href={`${baseUrl}/instance/${row.name}`}
                        target="_blank"
                        rel="noopener"
                        title={`Voir le site de ${row.name}`}
                        aria-label={`Voir le site de ${row.name}`}
                    >
                        <PublicIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                        size="small"
                        onClick={() => setTenantToUpdate(row)}
                        title={`Modifier ${row.name}`}
                        aria-label={`Modifier ${row.name}`}
                    >
                        <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    {row.name !== 'default' && (
                        <IconButton
                            size="small"
                            color="error"
                            onClick={() => setTenantToDelete(row)}
                            title={`Supprimer ${row.name}`}
                            aria-label={`Supprimer ${row.name}`}
                        >
                            <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                    )}
                </Stack>
            ),
        },
    ];

    const publishedCount = tenants.filter(({ published }) => published).length;

    return (
        <Box sx={{ p: { xs: 1.5, md: 2.5 } }}>
            <Stack
                direction="row"
                alignItems="center"
                flexWrap="wrap"
                columnGap={1}
                rowGap={1}
                sx={{ mb: 1.5 }}
            >
                <Typography
                    component="h1"
                    sx={{ fontSize: { xs: 17, md: 20 }, fontWeight: 600 }}
                >
                    Instances
                </Typography>
                {!isLoading && !isError && (
                    <Typography
                        sx={{
                            fontSize: 12,
                            color: 'text.secondary',
                            display: { xs: 'none', sm: 'block' },
                        }}
                    >
                        {plural(tenants.length, 'instance')} ·{' '}
                        {plural(publishedCount, 'publiée')}
                    </Typography>
                )}
                <Stack
                    direction="row"
                    alignItems="center"
                    gap={1}
                    sx={{ ml: 'auto', width: { xs: '100%', sm: 'auto' } }}
                >
                    <TextField
                        size="small"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Filtrer les instances…"
                        inputProps={{ 'aria-label': 'Filtrer les instances' }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon fontSize="small" />
                                </InputAdornment>
                            ),
                        }}
                        sx={{
                            flex: { xs: 1, sm: 'none' },
                            width: { sm: 220 },
                            backgroundColor: 'common.white',
                            // as high as the buttons next to it
                            '& .MuiInputBase-root': { height: 36 },
                        }}
                    />
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setIsCreateDialogOpen(true)}
                    >
                        Nouvelle instance
                    </Button>
                </Stack>
            </Stack>
            {isError ? (
                <Alert severity="error">
                    Erreur lors du chargement des instances :{' '}
                    {(error as Error)?.message || 'Erreur inconnue'}
                </Alert>
            ) : (
                <Box
                    sx={{
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                        backgroundColor: 'common.white',
                    }}
                >
                    <DataGrid
                        autoHeight
                        columnBuffer={columns.length}
                        getRowId={(row) => row._id}
                        rows={rows}
                        columns={columns}
                        loading={isLoading}
                        pageSize={pageSize}
                        onPageSizeChange={setPageSize}
                        rowsPerPageOptions={[25, 50, 100]}
                        disableSelectionOnClick
                        components={{ Toolbar }}
                        initialState={{
                            columns: { columnVisibilityModel: { _id: false } },
                        }}
                        sx={{ border: 0 }}
                    />
                </Box>
            )}
            <CreateTenantDialog
                isOpen={isCreateDialogOpen}
                handleClose={() => setIsCreateDialogOpen(false)}
                onError={handleLogout}
            />
            <UpdateTenantDialog
                isOpen={!!tenantToUpdate}
                tenant={tenantToUpdate}
                handleClose={() => setTenantToUpdate(null)}
                handleLogout={handleLogout}
            />
            <DeleteTenantDialog
                isOpen={!!tenantToDelete}
                tenant={tenantToDelete}
                onClose={() => setTenantToDelete(null)}
                onError={handleLogout}
            />
            <ToastContainer />
        </Box>
    );
};

export default Tenants;
