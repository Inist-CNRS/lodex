import { TaskStatus, toast } from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import HubIcon from '@mui/icons-material/Hub';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import {
    alpha,
    Box,
    Button,
    LinearProgress,
    Stack,
    Tooltip,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { useEffect, useState, type ReactNode } from 'react';
import { connect } from 'react-redux';
import { useHistory } from 'react-router';
import { Link } from 'react-router-dom';
import { DataGridToolbar, EmptyState, PageHeader } from '../ui';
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
                        size="small"
                        disabled={areEnrichmentsRunning}
                        onClick={() => setIsConfirmOpen(true)}
                    >
                        {translate('run_all')}
                    </Button>
                </span>
            </Tooltip>
        </>
    );
};

const FlowStep = ({
    icon,
    label,
    highlighted = false,
}: {
    icon: ReactNode;
    label: string;
    highlighted?: boolean;
}) => (
    <Stack
        direction="row"
        alignItems="center"
        gap={0.75}
        sx={{
            px: 1.5,
            py: 0.75,
            borderRadius: 5,
            fontSize: 13,
            whiteSpace: 'nowrap',
            border: 1,
            borderColor: highlighted ? 'primary.main' : 'divider',
            backgroundColor: (theme) =>
                highlighted
                    ? alpha(theme.palette.primary.main, 0.14)
                    : theme.palette.common.white,
            color: highlighted ? 'primary.dark' : 'text.primary',
            fontWeight: highlighted ? 500 : 400,
            '& svg': { fontSize: 18 },
        }}
    >
        {icon}
        {label}
    </Stack>
);

// A row goes through a web service and comes back as a new column
const EnrichmentIllustration = () => {
    const { translate } = useTranslate();
    const arrow = (
        <ArrowForwardIcon
            sx={{
                color: 'text.disabled',
                transform: { xs: 'rotate(90deg)', sm: 'none' },
            }}
        />
    );
    return (
        <Stack alignItems="center" gap={2} aria-hidden sx={{ mb: 1 }}>
            <Box
                sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    backgroundColor: (theme) =>
                        alpha(theme.palette.primary.main, 0.14),
                    color: 'primary.dark',
                    boxShadow: (theme) =>
                        `0 0 0 10px ${alpha(theme.palette.primary.main, 0.06)}`,
                }}
            >
                <AutoAwesomeIcon sx={{ fontSize: 32 }} />
            </Box>
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                alignItems="center"
                gap={1}
                sx={{ mt: 1 }}
            >
                <FlowStep
                    icon={<ViewColumnIcon />}
                    label={translate('sourceColumn')}
                />
                {arrow}
                <FlowStep icon={<HubIcon />} label={translate('web_service')} />
                {arrow}
                <FlowStep
                    icon={<AutoAwesomeIcon />}
                    label={translate('enrichment_empty_result')}
                    highlighted
                />
            </Stack>
        </Stack>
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
            icon={<AutoAwesomeIcon color="primary" />}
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
                            actions: (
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
