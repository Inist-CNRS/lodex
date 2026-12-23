import { TaskStatus, toast, type TaskStatusType } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AddIcon from '@mui/icons-material/Add';
import HubIcon from '@mui/icons-material/Hub';
import InventoryIcon from '@mui/icons-material/Inventory2';
import MemoryIcon from '@mui/icons-material/Memory';
import TableRowsIcon from '@mui/icons-material/TableRows';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Box, Button, LinearProgress } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { MouseEvent } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router';
import { Link } from 'react-router-dom';
import { fromPrecomputed } from '../selectors';
import type { State } from '../reducers';
import {
    DataGridToolbar,
    EmptyState,
    FlowIllustration,
    PageHeader,
} from '../ui';
import { launchPrecomputed } from './index';
import { PrecomputedStatus } from './PrecomputedStatus';
import { RunButton } from './RunButton';

type PrecomputedRow = {
    _id: string;
    name: string;
    webServiceUrl: string;
    sourceColumns: string[];
    status: TaskStatusType | '';
    startedAt?: string;
};

// Columns of the whole dataset go to a web service, which computes one result
const PrecomputedIllustration = () => {
    const { translate } = useTranslate();
    return (
        <FlowIllustration
            icon={<MemoryIcon />}
            steps={[
                {
                    icon: <TableRowsIcon />,
                    label: translate('source_columns_section'),
                },
                { icon: <HubIcon />, label: translate('web_service') },
                {
                    icon: <InventoryIcon />,
                    label: translate('precomputed_new_dataset'),
                    highlighted: true,
                },
            ]}
        />
    );
};

const monospace = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 14,
};

interface PrecomputedListProps {
    precomputedList: PrecomputedRow[];
    isLoading: boolean;
    onLaunchPrecomputed(params: { id: string; action: string }): void;
    isPrecomputedRunning?: boolean;
}

export const PrecomputedList = ({
    precomputedList,
    isLoading,
    isPrecomputedRunning,
    onLaunchPrecomputed,
}: PrecomputedListProps) => {
    const { translate } = useTranslate();
    const history = useHistory();

    const handleLaunchPrecomputed =
        (row: PrecomputedRow) => (event: MouseEvent) => {
            event.stopPropagation();
            if (isPrecomputedRunning) {
                toast(translate('pending_precomputed'), {
                    type: 'info',
                });
            }
            onLaunchPrecomputed({
                id: row._id,
                action:
                    row.status === TaskStatus.FINISHED ? 'relaunch' : 'launch',
            });
        };

    const header = (
        <PageHeader
            icon={<MemoryIcon color="primary" />}
            title={translate('precomputed')}
        />
    );

    if (!precomputedList.length) {
        return (
            <Box>
                {header}
                {isLoading ? (
                    <LinearProgress />
                ) : (
                    <EmptyState
                        illustration={<PrecomputedIllustration />}
                        title={translate('precomputed_empty_title')}
                        description={translate('precomputed_empty_description')}
                        action={
                            <Button
                                component={Link}
                                to="/data/precomputed/add"
                                variant="contained"
                                startIcon={<AddIcon />}
                                sx={{ mt: 1 }}
                            >
                                {translate('create_precomputed')}
                            </Button>
                        }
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
                    columns={[
                        {
                            field: 'name',
                            headerName: translate('fieldName'),
                            flex: 1,
                            minWidth: 160,
                        },
                        {
                            field: 'webServiceUrl',
                            headerName: translate('webServiceUrl'),
                            flex: 1.5,
                            minWidth: 200,
                            renderCell: ({ value }) => (
                                <Box
                                    component="span"
                                    title={value}
                                    sx={{
                                        ...monospace,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                    }}
                                >
                                    {value}
                                </Box>
                            ),
                        },
                        {
                            field: 'sourceColumns',
                            headerName: translate('sourceColumns'),
                            flex: 1,
                            minWidth: 140,
                            valueFormatter: ({ value }) =>
                                (value as string[] | undefined)?.join(', ') ||
                                '-',
                        },
                        {
                            field: 'status',
                            headerName: translate('precomputed_status'),
                            width: 170,
                            renderCell: ({ row }) => (
                                <PrecomputedStatus
                                    status={row.status}
                                    startedAt={row.startedAt}
                                />
                            ),
                        },
                        {
                            field: 'run',
                            headerName: translate('run'),
                            width: 110,
                            sortable: false,
                            renderCell: ({ row }) => (
                                <RunButton
                                    handleLaunchPrecomputed={handleLaunchPrecomputed(
                                        row,
                                    )}
                                    precomputedStatus={row.status}
                                />
                            ),
                        },
                        {
                            field: 'results',
                            headerName: translate('precomputed_results'),
                            width: 130,
                            sortable: false,
                            renderCell: ({ row }) =>
                                row.status === TaskStatus.FINISHED ? (
                                    <Button
                                        component={Link}
                                        to={`/data/existing/precomputation?precomputation=${row._id}`}
                                        size="small"
                                        startIcon={<VisibilityIcon />}
                                        // not the row click, which opens the settings
                                        onClick={(event: MouseEvent) =>
                                            event.stopPropagation()
                                        }
                                    >
                                        {translate('see_results')}
                                    </Button>
                                ) : (
                                    '-'
                                ),
                        },
                    ]}
                    rows={precomputedList}
                    getRowId={(row) => row._id}
                    autoHeight
                    hideFooter={precomputedList.length <= 100}
                    onRowClick={({ row }) =>
                        history.push(`/data/precomputed/${row._id}`)
                    }
                    components={{ Toolbar: DataGridToolbar }}
                    componentsProps={{
                        toolbar: {
                            addTo: '/data/precomputed/add',
                            addTooltip: translate('add_more_precomputed'),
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

const mapStateToProps = (state: State) => ({
    precomputedList: fromPrecomputed.precomputed(
        state,
    ) as unknown as PrecomputedRow[],
    isLoading: fromPrecomputed.isLoading(state),
    isPrecomputedRunning: !!fromPrecomputed
        .precomputed(state)
        .find(
            (precomputedData) =>
                precomputedData.status === TaskStatus.IN_PROGRESS ||
                precomputedData.status === TaskStatus.ON_HOLD,
        ),
});

const mapDispatchToProps = {
    onLaunchPrecomputed: launchPrecomputed,
};

export default connect(mapStateToProps, mapDispatchToProps)(PrecomputedList);
