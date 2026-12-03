import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import RefreshIcon from '@mui/icons-material/Refresh';
import TableChartIcon from '@mui/icons-material/TableChart';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import {
    DataGrid,
    getGridBooleanOperators,
    getGridNumericOperators,
    getGridStringOperators,
} from '@mui/x-data-grid';
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { connect } from 'react-redux';
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { TaskStatus } from '@lodex/common';

import {
    Box,
    Button,
    Chip,
    CircularProgress,
    IconButton,
    Stack,
    TablePagination,
    Tooltip,
    Typography,
} from '@mui/material';
import { useLocation } from 'react-router-dom';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import datasetApi from '../api/dataset';
import { fromEnrichments, fromParsing } from '../selectors';
import { DeleteFilteredButton } from './DeleteFilteredButton';
import { DeleteManyButton } from './DeleteManyButton';
import { DataGridToolbar } from '../ui';
import ParsingEditCell from './ParsingEditCell';

const COLUMN_TYPE = {
    MAIN: 'main',
    ENRICHMENT: 'enrichment',
};
const styles = {
    container: {
        flex: '1 1 auto',
        display: 'flex',
        flexDirection: 'column',
    },
    grid: {
        position: 'relative',
        flex: '1 1 auto',
        display: 'flex',
        // the height left by the data page, whatever is above it (title, the
        // site ready alert): the footer stays at the bottom of the window
        minHeight: '360px',
        border: 1,
        borderColor: 'divider',
        borderRadius: 1.5,
        overflow: 'hidden',
        backgroundColor: 'common.white',
    },
};

// @ts-expect-error TS7006
const getFiltersOperatorsForType = (type) => {
    switch (type) {
        case 'number':
            return getGridNumericOperators().filter(
                (operator) =>
                    operator.value === '=' ||
                    operator.value === '<' ||
                    operator.value === '>',
            );
        case 'boolean':
            return getGridBooleanOperators();
        default:
            return getGridStringOperators().filter(
                (operator) =>
                    operator.value === 'contains' ||
                    operator.value === 'equals',
            );
    }
};

// Rows already on screen stay readable while they are refreshed: the refresh
// icon spins instead of the overlay covering the grid. It watches the requests
// by itself: a render of the whole grid for each of them delays the rows, and
// closes an open column menu.
const RefreshButton = ({
    source,
    loading,
    onClick,
}: {
    source: string | null;
    loading: boolean;
    onClick: () => void;
}) => {
    const { translate } = useTranslate();
    const isFetching = useIsFetching({ queryKey: ['dataset-rows', source] });
    return (
        <Tooltip title={translate(`refresh_button`)}>
            <IconButton
                onClick={onClick}
                size="small"
                aria-label={translate('refresh_button')}
            >
                <RefreshIcon
                    sx={
                        loading || isFetching > 0
                            ? {
                                  animation: 'refresh-spin 1s linear infinite',
                                  '@keyframes refresh-spin': {
                                      to: { transform: 'rotate(360deg)' },
                                  },
                              }
                            : undefined
                    }
                />
            </IconButton>
        </Tooltip>
    );
};

type ColumnsToggleProps = {
    label: string;
    tooltip: string;
    isShown: boolean;
    isEnrichment?: boolean;
    onClick(): void;
};

const ColumnsToggle = ({
    label,
    tooltip,
    isShown,
    isEnrichment,
    onClick,
}: ColumnsToggleProps) => (
    <Tooltip title={tooltip}>
        <Button
            size="small"
            onClick={onClick}
            aria-pressed={isShown}
            color={isEnrichment ? 'primary' : 'inherit'}
            startIcon={isShown ? <VisibilityIcon /> : <VisibilityOffIcon />}
            sx={{
                borderRadius: 3,
                px: 1.25,
                textTransform: 'none',
                fontWeight: 400,
                opacity: isShown ? 1 : 0.55,
                ...(isEnrichment && {
                    color: 'primary.dark',
                    bgcolor: 'rgba(125, 189, 66, 0.12)',
                }),
            }}
        >
            {label}
        </Button>
    </Tooltip>
);

type ParsingFooterProps = {
    loadedColumns: number;
    enrichedColumns: number;
    showMainColumns: boolean;
    showEnrichmentColumns: boolean;
    onToggleMainColumns(): void;
    onToggleEnrichmentColumns(): void;
    source: string | null;
    loading: boolean;
    onRefresh(): void;
    count: number;
    page: number;
    limit: number;
    onPageChange(page: number): void;
    onLimitChange(limit: number): void;
};

// Column toggles, refresh and pagination, under the grid
const ParsingFooter = ({
    loadedColumns,
    enrichedColumns,
    showMainColumns,
    showEnrichmentColumns,
    onToggleMainColumns,
    onToggleEnrichmentColumns,
    source,
    loading,
    onRefresh,
    count,
    page,
    limit,
    onPageChange,
    onLimitChange,
}: ParsingFooterProps) => {
    const { translate } = useTranslate();
    return (
        <Stack
            direction="row"
            alignItems="center"
            flexWrap="wrap"
            columnGap={1}
            sx={{ borderTop: 1, borderColor: 'divider', px: 1.25, py: 0.25 }}
        >
            <ColumnsToggle
                label={translate('parsing_summary_columns', {
                    smart_count: loadedColumns,
                })}
                tooltip={translate('toggle_loaded')}
                isShown={showMainColumns}
                onClick={onToggleMainColumns}
            />
            {enrichedColumns > 0 && (
                <ColumnsToggle
                    label={translate('parsing_enriched_columns', {
                        smart_count: enrichedColumns,
                    })}
                    tooltip={translate('toggle_enriched')}
                    isShown={showEnrichmentColumns}
                    onClick={onToggleEnrichmentColumns}
                    isEnrichment
                />
            )}
            <Box sx={{ flex: 1 }} />
            <RefreshButton
                source={source}
                loading={loading}
                onClick={onRefresh}
            />
            <TablePagination
                component="div"
                count={count}
                page={page}
                rowsPerPage={limit}
                onPageChange={(_event, newPage) => onPageChange(newPage)}
                rowsPerPageOptions={[25, 50, 100]}
                labelRowsPerPage={translate('rows_per_page')}
                onRowsPerPageChange={(event) =>
                    onLimitChange(Number(event.target.value))
                }
                sx={{
                    '& .MuiTablePagination-toolbar': {
                        minHeight: 44,
                        pl: { xs: 0, sm: 2 },
                    },
                    // fits a phone: the "rows per page" select keeps its value
                    '& .MuiTablePagination-selectLabel': {
                        display: { xs: 'none', sm: 'block' },
                    },
                    '& .MuiTablePagination-input': { mr: { xs: 1, sm: 4 } },
                    '& .MuiTablePagination-actions': {
                        ml: { xs: 0.5, sm: 2.5 },
                    },
                }}
            />
        </Stack>
    );
};

interface ParsingResultComponentProps {
    // shown above the grid: "Jeu de données" or the precomputation name
    title?: string;
    // under the title, e.g. which precomputation the results come from
    notice?: ReactNode;
    precomputedId?: string;
    loadingParsingResult: boolean;
    totalLoadedLines?: number;
    enrichments?: object[];
    loadingEnrichments?: boolean;
}

export const ParsingResultComponent = ({
    title,
    notice,
    precomputedId,
    enrichments,
    loadingEnrichments,
    loadingParsingResult,
    totalLoadedLines,
}: ParsingResultComponentProps) => {
    const { translate } = useTranslate();

    const { search } = useLocation();
    const initialFilterModel = useMemo(() => {
        const searchParams = new URLSearchParams(search);
        const searchParamsFilteredUri = searchParams.get('uri');
        if (searchParamsFilteredUri) {
            return {
                items: [
                    {
                        columnField: 'uri',
                        operatorValue: 'contains',
                        value: searchParamsFilteredUri,
                    },
                ],
            };
        }

        return { items: [] };
    }, [search]);

    const [showEnrichmentColumns, setShowEnrichmentColumns] = useState(true);
    const [showMainColumns, setShowMainColumns] = useState(true);
    const [selectedRowIds, setSelectedRowIds] = useState([]);

    const [toggleDrawer, setToggleDrawer] = useState(false);
    const [selectedCell, setSelectedCell] = useState(null);

    const [skip, setSkip] = useState(0);
    const [limit, setLimit] = useState(25);
    const [sort, setSort] = useState({});
    const [filterModel, setFilterModel] = useState(initialFilterModel);

    // Follow the main dataset while it is being imported. Columns come from
    // the first documents, so they are reloaded too: lines saved after the
    // first reload may bring new keys.
    const loadedLines = precomputedId ? undefined : totalLoadedLines;
    const source = precomputedId ?? null;

    // Rows and columns are cached by react-query: coming back to a tab, a
    // page or a precomputation shows what was last fetched at once, then
    // refreshes it in the background. Overlapping reloads (page change,
    // import, enrichment) are deduplicated: only the last one updates the grid.
    // No refetch when the window gets the focus back: any render of the grid
    // closes its open column menu.
    const filter = filterModel.items.at(0);
    const datasetQuery = useQuery({
        queryKey: ['dataset-rows', source, { skip, limit, filter, sort }],
        queryFn: () =>
            datasetApi.getData({ precomputedId, skip, limit, filter, sort }),
        keepPreviousData: true,
        refetchOnWindowFocus: false,
    });
    const rowCount: number = datasetQuery.data?.count ?? 0;
    const rows = useMemo(() => {
        const datas = datasetQuery.data?.datas;
        if (!Array.isArray(datas)) return [];
        return datas.map((data) => ({ id: data._id, ...data }));
    }, [datasetQuery.data]);
    const refetchDataset = datasetQuery.refetch;
    // The rows changed (import, enrichment, deletion, edition): what is cached
    // for the other pages, filters and sorts is out of date, drop it.
    const queryClient = useQueryClient();
    const fetchDataset = useCallback(() => {
        queryClient.removeQueries({
            queryKey: ['dataset-rows', source],
            type: 'inactive',
        });
        return refetchDataset();
    }, [queryClient, source, refetchDataset]);

    const columnsQuery = useQuery({
        queryKey: ['dataset-columns', source],
        queryFn: async () => {
            const { columns, error } =
                await datasetApi.getDataColumns(precomputedId);
            // a failed request keeps the current columns instead of emptying the grid
            if (error) throw error;
            return columns as { key: string; type: string }[];
        },
        keepPreviousData: true,
        refetchOnWindowFocus: false,
        retry: false,
    });
    const columns = useMemo(() => columnsQuery.data ?? [], [columnsQuery.data]);
    const fetchColumns = columnsQuery.refetch;

    // Not a part of the query keys: a line count seen before would bring back
    // the rows and columns cached for it, older than the ones on screen.
    const lastLoadedLines = useRef(loadedLines);
    useEffect(() => {
        if (lastLoadedLines.current === loadedLines) return;
        lastLoadedLines.current = loadedLines;
        fetchColumns();
        fetchDataset();
    }, [loadedLines, fetchColumns, fetchDataset]);

    const columnsToShow = useMemo(() => {
        const getColumnsToShow = () => {
            // @ts-expect-error TS18048
            const enrichmentsNames = enrichments.map(
                // @ts-expect-error TS7006
                (enrichment) => enrichment.name,
            );

            const res = columns
                .filter(({ key }) => {
                    const isEnrichment = enrichmentsNames.includes(key);
                    return (
                        String(key).startsWith('_lodex') !== true &&
                        key !== '_id' &&
                        (key === 'uri' ||
                            (showEnrichmentColumns && isEnrichment) ||
                            (showMainColumns &&
                                !enrichmentsNames.includes(key)))
                    );
                })
                .map(({ key, type }) => {
                    const isEnrichment = enrichmentsNames.includes(key);
                    const isEnrichmentLoading =
                        isEnrichment &&
                        // @ts-expect-error TS18048
                        enrichments.some(
                            (enrichment) =>
                                // @ts-expect-error TS2339
                                enrichment.name === key &&
                                // @ts-expect-error TS2339
                                enrichment.status === TaskStatus.IN_PROGRESS,
                        );
                    const errorCount = isEnrichment
                        ? // @ts-expect-error TS18048
                          enrichments.find(
                              // @ts-expect-error TS7006
                              (enrichment) => enrichment.name === key,
                              // @ts-expect-error TS2339
                          )?.errorCount
                        : null;
                    return {
                        field: key,
                        headerName: errorCount
                            ? translate('header_name_with_errors', {
                                  name: key,
                                  errorCount,
                              })
                            : key,
                        headerClassName: errorCount
                            ? 'error-header'
                            : isEnrichment && 'enriched-header',
                        cellClassName: isEnrichment && 'enriched-column',
                        renderHeader: isEnrichment
                            ? () => (
                                  <Stack
                                      component="span"
                                      direction="row"
                                      alignItems="center"
                                      gap={0.5}
                                      className="MuiDataGrid-columnHeaderTitle"
                                  >
                                      <AutoAwesomeIcon sx={{ fontSize: 14 }} />
                                      {errorCount
                                          ? translate(
                                                'header_name_with_errors',
                                                {
                                                    name: key,
                                                    errorCount,
                                                },
                                            )
                                          : key}
                                  </Stack>
                              )
                            : undefined,
                        flex: 1,
                        minWidth: 150,
                        filterable: type !== 'object',
                        sortable: type !== 'object',
                        filterOperators: getFiltersOperatorsForType(type),
                        type: type === 'object' ? undefined : type, // "object" is not a DataGrid column type
                        // @ts-expect-error TS7006
                        renderCell: (params) => {
                            if (
                                isEnrichmentLoading &&
                                params.value === undefined
                            )
                                return (
                                    <CircularProgress
                                        variant="indeterminate"
                                        size={20}
                                    />
                                );
                            if (params.value === undefined) {
                                return <Chip size="small" label="undefined" />;
                            }
                            if (params.value === null) {
                                return <Chip size="small" label="null" />;
                            }
                            if (
                                typeof params.value === 'string' &&
                                (params.value.startsWith('[Error]') ||
                                    params.value.startsWith('ERROR') ||
                                    params.value.startsWith('TypeError'))
                            ) {
                                return (
                                    <Chip
                                        size="small"
                                        color="error"
                                        label="Error"
                                    />
                                );
                            }
                            const value = JSON.stringify(params.value);
                            return <div title={value}>{value}</div>;
                        },
                    };
                });

            return res;
        };

        return getColumnsToShow(
            // @ts-expect-error TS2554
            columns,
            showEnrichmentColumns,
            showMainColumns,
            enrichments,
        );
    }, [
        columns,
        showEnrichmentColumns,
        showMainColumns,
        enrichments,
        translate,
    ]);

    const numberOfColumns = useCallback(
        // @ts-expect-error TS7006
        (columnType) => {
            if (!columns || columns.length === 0 || !enrichments) return 0;
            return columns.filter(({ key }) => {
                const isEnrichmentColumn = enrichments.some(
                    // @ts-expect-error TS7006
                    (enrichment) => enrichment.name === key,
                );
                switch (columnType) {
                    case COLUMN_TYPE.MAIN:
                        return key !== '_id' && !isEnrichmentColumn;
                    case COLUMN_TYPE.ENRICHMENT:
                        return isEnrichmentColumn;
                    default:
                        return false;
                }
            }).length;
        },
        [columns, enrichments],
    );

    const onPageChange = (page: number) => {
        setSkip(page * limit);
    };

    const handleChangeRowsPerPage = (newLimit: number) => {
        setLimit(newLimit);
        setSkip(0);
    };

    // @ts-expect-error TS7006
    const handleFilterModelChange = useCallback((filterModel) => {
        setFilterModel(filterModel);
        setSkip(0);
    }, []);

    const handleFilteredRowsDeleted = useCallback(() => {
        // removing the filter fetches the rows again, under another key
        queryClient.removeQueries({
            queryKey: ['dataset-rows', source],
            type: 'inactive',
        });
        handleFilterModelChange({ items: [] });
    }, [handleFilterModelChange, queryClient, source]);

    // We need to initialize the filter model with the columns otherwise it gets erased by MUI datagrid somehow.
    const hasColumns = columnsQuery.data !== undefined;
    useEffect(() => {
        if (hasColumns) handleFilterModelChange(initialFilterModel);
    }, [hasColumns, handleFilterModelChange, initialFilterModel]);

    // An enrichment adds keys without adding lines: when one changes status,
    // reload the columns and rows, keeping the filter and page of the admin.
    // Not while the enrichments load, and not on their first load: the grid
    // fetched both when it mounted.
    const enrichmentsState =
        precomputedId || loadingEnrichments
            ? undefined
            : enrichments
                  // @ts-expect-error TS2339
                  ?.map(({ name, status }) => `${name}:${status}`)
                  .join();
    const lastEnrichmentsState = useRef<string>();
    useEffect(() => {
        if (enrichmentsState === undefined) {
            return;
        }
        const previous = lastEnrichmentsState.current;
        lastEnrichmentsState.current = enrichmentsState;
        if (previous === undefined || previous === enrichmentsState) {
            return;
        }
        fetchColumns();
        fetchDataset();
        // only a status change reloads, not a new page or filter
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enrichmentsState]);

    // @ts-expect-error TS7006
    const handleSortModelChange = (sortModel) => {
        setSort({
            sortBy: sortModel[0]?.field,
            sortDir: sortModel[0]?.sort,
        });
    };

    // @ts-expect-error TS7006
    const handleCellClick = (params) => {
        if (params.field === '__check__') {
            return;
        }
        setSelectedCell(params);
        setToggleDrawer(true);
    };

    // the size of the whole source, not of the current filter
    const isFiltered = ![undefined, ''].includes(filter?.value);
    const [total, setTotal] = useState<number>();
    useEffect(() => {
        if (!isFiltered && datasetQuery.data && !datasetQuery.isPreviousData) {
            setTotal(datasetQuery.data.count);
        }
    }, [isFiltered, datasetQuery.data, datasetQuery.isPreviousData]);
    const loadedColumns = numberOfColumns(COLUMN_TYPE.MAIN);
    const enrichedColumns = numberOfColumns(COLUMN_TYPE.ENRICHMENT);
    const TitleIcon = precomputedId ? FolderOpenIcon : TableChartIcon;

    return (
        <Box sx={styles.container}>
            {title !== undefined && (
                <Stack
                    direction="row"
                    alignItems="baseline"
                    flexWrap="wrap"
                    columnGap={1}
                    sx={{ mb: 1.5 }}
                >
                    <Typography
                        component="h1"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            alignSelf: 'center',
                            gap: 0.75,
                            fontSize: { xs: 17, md: 20 },
                            fontWeight: 600,
                            color: 'text.primary',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        <TitleIcon color="primary" />
                        {title}
                    </Typography>
                    {total !== undefined && (
                        <Typography
                            sx={{
                                fontSize: 12,
                                color: 'text.secondary',
                                display: { xs: 'none', sm: 'block' },
                            }}
                        >
                            {translate('dataset_size', {
                                smart_count: total,
                                columns: loadedColumns + enrichedColumns,
                            })}
                        </Typography>
                    )}
                </Stack>
            )}
            {notice}
            <Box sx={styles.grid}>
                <DataGrid
                    // @ts-expect-error TS2322
                    columns={columnsToShow}
                    rows={rows}
                    getRowId={(row) => row._id}
                    rowCount={rowCount}
                    loading={datasetQuery.isLoading}
                    pageSize={limit}
                    checkboxSelection
                    paginationMode="server"
                    onPageChange={onPageChange}
                    onPageSizeChange={setLimit}
                    sortingMode="server"
                    onSortModelChange={handleSortModelChange}
                    filterMode="server"
                    filterModel={filterModel}
                    rowBuffer={limit ?? 100}
                    columnBuffer={columnsToShow.length}
                    onFilterModelChange={handleFilterModelChange}
                    rowsPerPageOptions={[10, 25, 50]}
                    disableSelectionOnClick={true}
                    onCellClick={handleCellClick}
                    selectionModel={selectedRowIds}
                    // @ts-expect-error TS2322
                    onSelectionModelChange={setSelectedRowIds}
                    components={{
                        Footer: ParsingFooter,
                        Toolbar: DataGridToolbar,
                    }}
                    componentsProps={{
                        toolbar: {
                            addTo: '/data/add',
                            addTooltip: translate('add_more_data'),
                            endActions: (
                                <>
                                    <DeleteManyButton
                                        selectedRowIds={selectedRowIds}
                                        reloadDataset={fetchDataset}
                                    />
                                    {filterModel.items.length > 0 && (
                                        <DeleteFilteredButton
                                            filter={filterModel.items[0]}
                                            reloadDataset={
                                                handleFilteredRowsDeleted
                                            }
                                        />
                                    )}
                                </>
                            ),
                        },
                        footer: {
                            loadedColumns,
                            enrichedColumns,
                            showMainColumns,
                            showEnrichmentColumns,
                            onToggleMainColumns: () =>
                                setShowMainColumns(!showMainColumns),
                            onToggleEnrichmentColumns: () =>
                                setShowEnrichmentColumns(
                                    !showEnrichmentColumns,
                                ),
                            source,
                            loading: loadingParsingResult,
                            onRefresh: () => fetchDataset(),
                            count: rowCount,
                            page: skip / limit,
                            limit,
                            onPageChange,
                            onLimitChange: handleChangeRowsPerPage,
                        } satisfies ParsingFooterProps,
                    }}
                    sx={{
                        border: 0,
                        borderRadius: 0,
                        '& .MuiDataGrid-columnHeaders': {
                            backgroundColor: 'background.default',
                        },
                        '& .MuiDataGrid-cell': { cursor: 'pointer' },
                        '& .MuiDataGrid-cell:not(.MuiDataGrid-cellCheckbox):hover':
                            {
                                boxShadow: (theme) =>
                                    `inset 0 0 0 1px ${theme.palette.primary.main}`,
                            },
                        '& .enriched-column': {
                            backgroundColor: 'rgba(125, 189, 66, 0.08)',
                        },
                        '& .enriched-header': { color: 'primary.dark' },
                        '& .error-header': { color: 'warning.main' },
                    }}
                />
            </Box>
            {selectedCell && (
                <ParsingEditCell
                    open={toggleDrawer}
                    cell={selectedCell}
                    precomputedId={precomputedId}
                    onClose={() => setToggleDrawer(false)}
                    onSaved={fetchDataset}
                />
            )}
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    loadingParsingResult: fromParsing.isParsingLoading(state),
    totalLoadedLines: fromParsing.getTotalLoadedLines(state),
    enrichments: fromEnrichments.enrichments(state),
    loadingEnrichments: fromEnrichments.isLoadEnrichmentsPending(state),
});

export default connect(mapStateToProps)(ParsingResultComponent);
