import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import { Alert, Box, LinearProgress } from '@mui/material';
import {
    DataGrid,
    getGridDateOperators,
    getGridStringOperators,
} from '@mui/x-data-grid';
import { useMemo, useState } from 'react';
import { useHistory } from 'react-router';
import FieldInternalIcon from '@lodex/frontend-common/fields/FieldInternalIcon';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import withInitialData from '../withInitialData';
import { AnnotationProposedValue } from './AnnotationProposedValue';
import { DataGridToolbar, EmptyState, PageHeader } from '../ui';
import { AnnotationStatusChip } from './AnnotationStatusChip';
import { CellWithTooltip } from './CellWithTooltip';
import { DeleteFilteredButton } from './DeleteFilteredButton';
import { DeleteManyButton } from './DeleteManyButton';
import { FieldScopeFilter } from './filters/FieldScopeFilter';
import { KindFilter } from './filters/KindFilter';
import { StatusFilter } from './filters/StatusFilter';
import { useGetAnnotations } from './hooks/useGetAnnotations';
import { ResourceTitleCell } from './ResourceTitleCell';
import { ResourceUriCell } from './ResourceUriCell';

export const AnnotationList = () => {
    const history = useHistory();
    const { translate } = useTranslate();
    const [page, setPage] = useState(0);
    const [perPage, setPerPage] = useState(25);
    const [sortBy, setSortBy] = useState('createdAt');
    const [sortDir, setSortDir] = useState('desc');
    const [filter, setFilter] = useState({});

    const { isLoading, error, data, isFetching } = useGetAnnotations({
        page,
        perPage,
        sortDir,
        sortBy,
        filter,
    });
    const [selectedRowIds, setSelectedRowIds] = useState([]);

    // @ts-expect-error TS7006
    const onPageChange = (page) => {
        setPage(page);
    };
    // @ts-expect-error TS7006
    const handleSortModelChange = (sortModel) => {
        setSortBy(sortModel[0]?.field);
        setSortDir(sortModel[0]?.sort);
    };

    // @ts-expect-error TS7006
    const handleFilterModelChange = (filterModel) => {
        if (filterModel.items.length === 0) {
            setFilter({});
            return;
        }
        const { columnField, operatorValue, value } = filterModel.items[0];
        setFilter({
            filterBy:
                columnField === 'resource' ? 'resource.title' : columnField,
            filterOperator: operatorValue,
            filterValue: value,
        });
        setPage(0);
    };

    // @ts-expect-error TS7006
    const handleRowClick = (params) => {
        history.push(`/annotations/${params.row._id}`);
    };

    const columns = useMemo(() => {
        return [
            {
                field: 'resourceUri',
                headerName: translate('annotation_resource_uri'),
                flex: 1,
                minWidth: 80,
                filterOperators: getGridStringOperators().filter(
                    (operator) =>
                        operator.value === 'contains' ||
                        operator.value === 'equals',
                ),
                // @ts-expect-error TS7031
                renderCell({ row }) {
                    return <ResourceUriCell row={row} />;
                },
            },
            {
                field: 'resource',
                headerName: translate('annotation_resource_header'),
                flex: 1,
                minWidth: 80,
                sortable: false,
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell: ({ row }) => {
                    return <ResourceTitleCell row={row} />;
                },
            },
            {
                field: 'kind',
                headerName: translate('annotation_kind'),
                flex: 1,
                minWidth: 80,
                sortable: true,
                filterOperators: getGridStringOperators()
                    .filter((operator) => operator.value === 'equals')
                    .map((operator) => ({
                        ...operator,
                        InputComponent: KindFilter,
                    })),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <CellWithTooltip value={translate(value)} />;
                },
            },
            {
                field: 'field.label',
                headerName: translate('annotation_field_label'),
                // @ts-expect-error TS7031
                valueGetter: ({ row }) => row?.field?.label,
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return (
                        <CellWithTooltip
                            value={
                                value ?? translate('annotation_field_not_found')
                            }
                        />
                    );
                },
                flex: 1,
                minWidth: 80,
                sortable: false,
            },
            {
                field: 'field.name',
                headerName: translate('annotation_field_name'),
                // @ts-expect-error TS7031
                valueGetter: ({ row }) => row?.field?.name,
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    if (!value) {
                        return null;
                    }
                    return <CellWithTooltip value={`[${value}]`} />;
                },
                flex: 1,
                minWidth: 80,
                sortable: false,
            },
            {
                field: 'field.internalScopes',
                headerName: translate('annotation_field_internal_scopes'),
                // @ts-expect-error TS7031
                valueGetter: ({ row }) =>
                    row?.field ? row.field?.internalScopes ?? [] : null,
                filterOperators: getGridStringOperators()
                    .filter((operator) => operator.value === 'contains')
                    .map((operator) => ({
                        ...operator,
                        InputComponent: FieldScopeFilter,
                    })),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    if (!value) {
                        return null;
                    }

                    return (
                        <>
                            {/*
                             // @ts-expect-error TS7006 */}
                            {value.map((scope) => (
                                <FieldInternalIcon
                                    key={scope}
                                    scope={scope}
                                    p={{ t: translate }}
                                />
                            ))}
                        </>
                    );
                },
                flex: 1,
                minWidth: 80,
                sortable: false,
            },
            {
                field: 'field.internalName',
                // @ts-expect-error TS7031
                valueGetter: ({ row }) => row?.field,
                headerName: translate('annotation_field_internal_name'),
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <CellWithTooltip value={value?.internalName} />;
                },
                flex: 1,
                minWidth: 80,
                sortable: false,
            },
            {
                field: 'initialValue',
                headerName: translate('annotation_initial_value'),
                flex: 1,
                minWidth: 80,
                sortable: false,
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <CellWithTooltip value={value} />;
                },
            },
            {
                field: 'proposedValue',
                headerName: translate('annotation_proposed_value', {
                    smart_count: 2,
                }),
                flex: 1,
                minWidth: 80,
                sortable: false,
                // @ts-expect-error TS7031
                renderCell: ({ row, value }) => {
                    return (
                        <AnnotationProposedValue
                            proposedValue={value}
                            field={row.field}
                        />
                    );
                },
            },
            {
                field: 'authorName',
                headerName: translate('annotation_authorName'),
                flex: 1,
                minWidth: 80,
                sortable: false,
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell({ value }) {
                    return <CellWithTooltip value={value} />;
                },
            },
            {
                field: 'comment',
                headerName: translate('annotation_comment'),
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                flex: 1,
                minWidth: 80,
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <CellWithTooltip value={value} />;
                },
            },
            {
                field: 'status',
                headerName: translate('annotation_status'),
                filterOperators: getGridStringOperators()
                    .filter((operator) => operator.value === 'equals')
                    .map((operator) => ({
                        ...operator,
                        InputComponent: StatusFilter,
                    })),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <AnnotationStatusChip status={value} />;
                },
                flex: 1,
                minWidth: 80,
                sortable: true,
            },
            {
                field: 'administrator',
                headerName: translate('annotation_administrator'),
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                flex: 1,
                minWidth: 80,
                sortable: true,
                // @ts-expect-error TS7031
                renderCell({ value }) {
                    return <CellWithTooltip value={value} />;
                },
            },
            {
                field: 'internalComment',
                headerName: translate('annotation_internal_comment'),
                filterOperators: getGridStringOperators().filter(
                    (operator) => operator.value === 'contains',
                ),
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return <CellWithTooltip value={value} />;
                },
                flex: 1,
                minWidth: 80,
                sortable: true,
            },
            {
                field: 'createdAt',
                headerName: translate('annotation_created_at'),

                flex: 1,
                minWidth: 80,
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return (
                        <CellWithTooltip
                            value={new Date(value).toLocaleDateString()}
                        />
                    );
                },
                filterOperators: getGridDateOperators().filter((operator) =>
                    ['is', 'after', 'before'].includes(operator.value),
                ),
                filterable: true,
            },
            {
                field: 'updatedAt',
                headerName: translate('annotation_updated_at'),

                flex: 1,
                minWidth: 80,
                // @ts-expect-error TS7031
                renderCell: ({ value }) => {
                    return (
                        <CellWithTooltip
                            value={new Date(value).toLocaleDateString()}
                        />
                    );
                },
                filterOperators: getGridDateOperators().filter((operator) =>
                    ['is', 'after', 'before'].includes(operator.value),
                ),
                filterable: true,
            },
        ];
    }, [translate]);

    const header = (
        <PageHeader
            icon={<ChatBubbleOutlineIcon color="primary" />}
            title={translate('annotations')}
            meta={translate('annotations_description')}
        />
    );

    if (error) {
        console.error(error);
        return (
            <Box>
                {header}
                <Alert severity="error">
                    {translate('annotation_query_error')}
                </Alert>
            </Box>
        );
    }

    const isFiltered = Object.keys(filter).length > 0;
    if (!isFiltered && !data?.fullTotal) {
        return (
            <Box>
                {header}
                {isLoading ? (
                    <LinearProgress />
                ) : (
                    <EmptyState
                        illustration={
                            <ChatBubbleOutlineIcon
                                color="primary"
                                sx={{ fontSize: 48 }}
                            />
                        }
                        title={translate('annotations_empty_title')}
                        description={translate('annotations_empty_description')}
                    />
                )}
            </Box>
        );
    }

    return (
        <Box>
            {header}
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
                    rowBuffer={50}
                    columnBuffer={columns.length}
                    loading={isLoading || isFetching}
                    columns={columns}
                    checkboxSelection
                    // @ts-expect-error TS2322
                    onSelectionModelChange={setSelectedRowIds}
                    selectionModel={selectedRowIds}
                    rows={data?.data || []}
                    getRowId={({ _id }) => _id}
                    rowCount={data?.fullTotal || 0}
                    page={page}
                    pageSize={perPage}
                    sortModel={
                        sortBy
                            ? [
                                  {
                                      field: sortBy,
                                      sort: sortDir as 'asc' | 'desc',
                                  },
                              ]
                            : []
                    }
                    paginationMode="server"
                    sortingMode="server"
                    filterMode="server"
                    onPageChange={onPageChange}
                    onPageSizeChange={setPerPage}
                    onSortModelChange={handleSortModelChange}
                    onFilterModelChange={handleFilterModelChange}
                    rowsPerPageOptions={[10, 25, 50]}
                    components={{ Toolbar: DataGridToolbar }}
                    componentsProps={{
                        toolbar: {
                            endActions: (
                                <>
                                    <DeleteFilteredButton
                                        rowCount={data?.fullTotal || 0}
                                    />
                                    <DeleteManyButton
                                        selectedRowIds={selectedRowIds}
                                    />
                                </>
                            ),
                        },
                    }}
                    onRowClick={handleRowClick}
                    initialState={{
                        columns: {
                            columnVisibilityModel: {
                                'field.name': false,
                                'field.internalName': false,
                                comment: false,
                                internalComment: false,
                                updatedAt: false,
                            },
                        },
                    }}
                    sx={{
                        border: 0,
                        '& .MuiDataGrid-row': { cursor: 'pointer' },
                    }}
                />
            </Box>
        </Box>
    );
};

export default withInitialData(AnnotationList, true);
