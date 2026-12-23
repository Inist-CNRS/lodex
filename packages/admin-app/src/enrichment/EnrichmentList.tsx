import { TaskStatus, toast } from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AddIcon from '@mui/icons-material/Add';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import HubIcon from '@mui/icons-material/Hub';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import { Box, Button, LinearProgress, Tooltip } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router';
import { Link } from 'react-router-dom';
import {
    DataGridToolbar,
    EmptyState,
    FlowIllustration,
    PageHeader,
} from '../ui';
import { EnrichmentErrors } from './EnrichmentErrors';
import EnrichmentStatus from './EnrichmentStatus';
import {
    launchAllEnrichment,
    launchAllEnrichmentClearError,
    retryEnrichment,
    type Enrichment,
} from './index';
import RunButton from './RunButton';

const RunAllButton = ({
    onLaunchAllEnrichment,
    areEnrichmentsRunning,
}: {
    onLaunchAllEnrichment(): void;
    areEnrichmentsRunning: boolean;
}) => {
    const { translate } = useTranslate();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    return (
        <>
            <ConfirmPopup
                isOpen={isConfirmOpen}
                onCancel={() => setIsConfirmOpen(false)}
                onConfirm={() => {
                    onLaunchAllEnrichment();
                    setIsConfirmOpen(false);
                }}
                title={translate('run_all_enrichment_modal_title')}
                description={translate('run_all_enrichment_modal_content')}
                confirmLabel={translate('run_all')}
                cancelLabel={translate('cancel')}
            />
            <Tooltip title={translate('run_all')}>
                <span>
                    <Button
                        startIcon={<PlayArrowIcon />}
                        variant="outlined"
                        disabled={areEnrichmentsRunning}
                        sx={{ my: 0.5 }}
                        onClick={() => setIsConfirmOpen(true)}
                    >
                        {translate('run_all')}
                    </Button>
                </span>
            </Tooltip>
        </>
    );
};

// A row goes through a web service and comes back as a new column
const EnrichmentIllustration = () => {
    const { translate } = useTranslate();
    return (
        <FlowIllustration
            icon={<PlaylistAddIcon />}
            steps={[
                { icon: <ViewColumnIcon />, label: translate('sourceColumn') },
                { icon: <HubIcon />, label: translate('web_service') },
                {
                    icon: <PlaylistAddIcon />,
                    label: translate('enrichment_empty_result'),
                    highlighted: true,
                },
            ]}
        />
    );
};

type EnrichmentListProps = {
    enrichments: Enrichment[];
    isLoadEnrichmentsPending: boolean;
    isRunAllEnrichmentPending: boolean;
    runAllEnrichmentError: string | null;
    onLaunchAllEnrichment: () => void;
    onRetryEnrichment: (value: { id: string }) => void;
    onRunAllEnrichmentClearError: () => void;
};

export const EnrichmentList = ({
    enrichments,
    isLoadEnrichmentsPending,
    isRunAllEnrichmentPending,
    runAllEnrichmentError,
    onLaunchAllEnrichment,
    onRetryEnrichment,
    onRunAllEnrichmentClearError,
}: EnrichmentListProps) => {
    const { translate } = useTranslate();
    const history = useHistory();
    const areEnrichmentsRunning =
        enrichments.some(
            (enrichment) => enrichment.status === TaskStatus.IN_PROGRESS,
        ) ||
        isLoadEnrichmentsPending ||
        isRunAllEnrichmentPending;

    useEffect(() => {
        if (!runAllEnrichmentError) {
            return;
        }

        toast(translate(runAllEnrichmentError), {
            type: 'error',
        });

        onRunAllEnrichmentClearError();
    }, [runAllEnrichmentError, translate, onRunAllEnrichmentClearError]);

    const header = (
        <PageHeader
            icon={<PlaylistAddIcon color="primary" />}
            title={translate('enrichment')}
        />
    );

    if (!enrichments.length) {
        return (
            <Box>
                {header}
                {isLoadEnrichmentsPending ? (
                    <LinearProgress />
                ) : (
                    <EmptyState
                        illustration={<EnrichmentIllustration />}
                        title={translate('enrichment_empty_title')}
                        description={translate('enrichment_empty_description')}
                        action={
                            <Button
                                component={Link}
                                to="/data/enrichment/add"
                                variant="contained"
                                startIcon={<AddIcon />}
                                sx={{ mt: 1 }}
                            >
                                {translate('create_enrichment')}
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
                            field: 'sourceColumn',
                            headerName: translate('sourceColumn'),
                            flex: 1,
                            minWidth: 130,
                            valueFormatter: ({ value }) => value || '-',
                        },
                        {
                            field: 'subPath',
                            headerName: translate('subPath'),
                            width: 110,
                            valueFormatter: ({ value }) => value || '-',
                        },
                        {
                            field: 'advancedMode',
                            headerName: translate('advancedMode'),
                            width: 120,
                            renderCell: ({ value }) =>
                                value ? (
                                    <CheckIcon
                                        color="primary"
                                        titleAccess={translate('advancedMode')}
                                    />
                                ) : (
                                    <CloseIcon
                                        sx={{ color: 'text.disabled' }}
                                    />
                                ),
                        },
                        {
                            field: 'status',
                            headerName: translate('enrichment_status'),
                            width: 140,
                            renderCell: (params) => (
                                <EnrichmentStatus id={params.row._id} />
                            ),
                        },
                        {
                            field: 'run',
                            headerName: translate('run'),
                            width: 110,
                            sortable: false,
                            renderCell: (params) => (
                                <RunButton id={params.row._id} />
                            ),
                        },
                        {
                            field: 'errorCount',
                            headerName: translate('errors'),
                            width: 220,
                            renderCell: (params) => (
                                <EnrichmentErrors
                                    errorCount={params.row.errorCount}
                                    onRetry={() =>
                                        onRetryEnrichment({
                                            id: params.row._id,
                                        })
                                    }
                                />
                            ),
                        },
                    ]}
                    rows={enrichments}
                    getRowId={(row) => row._id}
                    autoHeight
                    hideFooter={enrichments.length <= 100}
                    onRowClick={(params) =>
                        history.push(`/data/enrichment/${params.row._id}`)
                    }
                    components={{ Toolbar: DataGridToolbar }}
                    componentsProps={{
                        toolbar: {
                            addTo: '/data/enrichment/add',
                            addTooltip: translate('add_more_enrichment'),
                            // next to "Add", as its secondary action
                            endActions: (
                                <RunAllButton
                                    onLaunchAllEnrichment={
                                        onLaunchAllEnrichment
                                    }
                                    areEnrichmentsRunning={
                                        areEnrichmentsRunning
                                    }
                                />
                            ),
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

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    enrichments: state.enrichment.enrichments,
    isLoadEnrichmentsPending: state.enrichment.isLoadEnrichmentsPending,
    isRunAllEnrichmentPending: state.enrichment.isRunAllEnrichmentPending,
    runAllEnrichmentError: state.enrichment.runAllEnrichmentError,
});

const mapDispatchToProps = {
    onLaunchAllEnrichment: launchAllEnrichment,
    onRetryEnrichment: retryEnrichment,
    onRunAllEnrichmentClearError: launchAllEnrichmentClearError,
};

export default connect(mapStateToProps, mapDispatchToProps)(EnrichmentList);
