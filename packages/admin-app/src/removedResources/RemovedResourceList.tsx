import RestoreIcon from '@mui/icons-material/Restore';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Box, Button, LinearProgress } from '@mui/material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import moment from 'moment';
import { useEffect, useState } from 'react';
import { connect } from 'react-redux';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { fromRemovedResources } from '../selectors';
import { DataGridToolbar, EmptyState } from '../ui';
import {
    loadRemovedResourcePage as loadRemovedResourcePageAction,
    restoreRessource as restoreRessourceAction,
} from './index';

type Resource = {
    uri: string;
    removedAt: string;
    reason: string;
    [key: string]: unknown;
};

interface RemovedResourceListComponentProps {
    columns: { name: string; label: string }[];
    currentPage: number;
    resources: Resource[];
    loading: boolean;
    loadRemovedResourcePage(payload: { page: number; perPage: number }): void;
    restoreRessource(uri: string): void;
    total: number;
}

export const RemovedResourceListComponent = ({
    columns,
    currentPage,
    resources,
    loading,
    loadRemovedResourcePage,
    restoreRessource,
    total,
}: RemovedResourceListComponentProps) => {
    const { translate } = useTranslate();
    const [perPage, setPerPage] = useState(10);

    useEffect(() => {
        loadRemovedResourcePage({ page: currentPage, perPage });
        // the page and its size then change through the grid
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadRemovedResourcePage]);

    if (!total && !currentPage) {
        return loading ? (
            <LinearProgress />
        ) : (
            <EmptyState
                illustration={
                    <VisibilityOffIcon color="primary" sx={{ fontSize: 48 }} />
                }
                title={translate('hidden_resources_empty_title')}
                description={translate('hidden_resources_empty_description')}
            />
        );
    }

    const gridColumns: GridColDef[] = [
        // the action first: seen without scrolling the columns
        {
            field: 'restore',
            headerName: '',
            width: 130,
            sortable: false,
            filterable: false,
            disableColumnMenu: true,
            renderCell: ({ row }) => (
                <Button
                    size="small"
                    variant="outlined"
                    className="btn-restore-resource"
                    startIcon={<RestoreIcon />}
                    // once: a second restore of the same resource fails
                    disabled={loading}
                    onClick={() => restoreRessource(row.uri)}
                >
                    {translate('restore')}
                </Button>
            ),
        },
        {
            field: 'removedAt',
            headerName: translate('hidden_at'),
            width: 120,
            // only the current page is loaded: the grid can't sort them all
            sortable: false,
            valueFormatter: ({ value }) =>
                value ? moment(value).format('L') : '',
        },
        {
            field: 'reason',
            headerName: translate('removed_reason'),
            flex: 1,
            minWidth: 220,
            sortable: false,
        },
        ...columns.map(({ name, label }) => ({
            field: name,
            headerName: label,
            minWidth: 140,
            flex: 1,
            sortable: false,
        })),
    ];

    return (
        <Box
            className="hidden_resources"
            sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.5,
                backgroundColor: 'common.white',
            }}
        >
            <DataGrid
                autoHeight
                columnBuffer={gridColumns.length}
                columns={gridColumns}
                rows={resources}
                getRowId={({ uri }) => uri}
                loading={loading}
                rowCount={total}
                page={currentPage}
                pageSize={perPage}
                paginationMode="server"
                onPageChange={(page) =>
                    loadRemovedResourcePage({ page, perPage })
                }
                onPageSizeChange={(size) => {
                    setPerPage(size);
                    loadRemovedResourcePage({ page: 0, perPage: size });
                }}
                rowsPerPageOptions={[10, 25, 50]}
                // as for the sort, the server does not filter
                disableColumnFilter
                disableSelectionOnClick
                components={{ Toolbar: DataGridToolbar }}
                sx={{ border: 0 }}
            />
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    loading: fromRemovedResources.isRemovedResourceLoading(state),
    columns: fromFields.getCollectionFields(state),
    currentPage: fromRemovedResources.getRemovedResourceCurrentPage(state),
    resources: fromRemovedResources.getRemovedResourceItems(state),
    total: fromRemovedResources.getRemovedResourceTotal(state),
});

const mapDispatchToProps = {
    loadRemovedResourcePage: loadRemovedResourcePageAction,
    restoreRessource: restoreRessourceAction,
};

export default connect(
    mapStateToProps,
    mapDispatchToProps,
)(RemovedResourceListComponent);
