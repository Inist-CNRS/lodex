import {
    Box,
    Button,
    ButtonBase,
    CircularProgress,
    LinearProgress,
    Popover,
    Stack,
    Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { publish, publishSuccess, publishError } from '../publish';
import { connect } from 'react-redux';
import { DEFAULT_TENANT, ProgressStatus, toast } from '@lodex/common';
import { Cancel } from '@mui/icons-material';
import jobsApi from '../api/job';
import CancelProcessDialog from './CancelProcessDialog';
import { publicationCleared } from '../publication';
import Warning from '@mui/icons-material/Warning';
import { loadParsingResult } from '../parsing';
import { importFinished } from '../upload';
import { clearPublished } from '../clear';
import { fromPublication } from '../selectors';
import { finishProgress } from '../progress/reducer';
import { loadEnrichments } from '../enrichment';
import { loadPrecomputed } from '../precomputed';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ErrorWithDetail } from '@lodex/frontend-common/components/ErrorWithDetail';

interface JobProgressComponentProps {
    hasPublishedDataset: boolean;
    handlePublishSuccess(...args: unknown[]): unknown;
    handlePublishError(...args: unknown[]): unknown;
    handleCancelPublication(...args: unknown[]): unknown;
    loadParsingResult(...args: unknown[]): unknown;
    importFinished(...args: unknown[]): unknown;
    handleRepublish(...args: unknown[]): unknown;
    finishProgress(...args: unknown[]): unknown;
    loadEnrichments(...args: unknown[]): unknown;
    loadPrecomputed(...args: unknown[]): unknown;
}

const JobProgressComponent = (props: JobProgressComponentProps) => {
    const {
        hasPublishedDataset,
        handlePublishSuccess,
        handlePublishError,
        handleCancelPublication,
        loadParsingResult,
        importFinished,
        handleRepublish,
        finishProgress,
        loadEnrichments,
        loadPrecomputed,
    } = props;
    const { translate } = useTranslate();
    const [progress, setProgress] = useState();
    const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
    const [detailAnchor, setDetailAnchor] = useState<HTMLElement | null>(null);
    const [hasLoadedParsingResult, setHasLoadedParsingResult] = useState(false);

    useEffect(() => {
        if (progress) {
            return;
        }
        setIsCancelDialogOpen(false);
        setDetailAnchor(null);
    }, [progress]);

    useEffect(() => {
        const socket = io();
        const tenant = sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;
        const dbName = sessionStorage.getItem('lodex-dbName');

        socket.on(`${dbName}_${tenant}-progress`, (data) => {
            data.isJobProgress =
                data.status !== ProgressStatus.PENDING &&
                (data.type === 'enricher' ||
                    data.type === 'precomputer' ||
                    data.type === 'publisher' ||
                    data.type === 'import');
            setProgress(data);
            if (data.status === ProgressStatus.PENDING) {
                finishProgress();
            }
        });

        socket.on(`${dbName}_${tenant}-publisher`, (data) => {
            if (data.success) {
                handlePublishSuccess();
                // @ts-expect-error TS2554
                setProgress();
            }
            if (!data.success && !data.isPublishing && data.message) {
                handlePublishError(data);
                if (data.message === 'cancelled_publish') {
                    toast(translate('cancelled_publish'), {
                        type: 'success',
                    });
                } else {
                    // a translation key, or the raw error
                    toast(
                        `${translate('error')} : ${translate(data.message)}`,
                        {
                            type: 'error',
                        },
                    );
                }
            }
        });

        socket.on(`${dbName}_${tenant}-import`, (data) => {
            // before loadParsingResult: the upload saga waits for its result
            if (!data.isImporting) {
                importFinished(data);
            }
            if (!data.isImporting && data.success) {
                loadParsingResult();
                setHasLoadedParsingResult(false);
            }
            if (data.success && hasPublishedDataset) {
                handleRepublish();
            }
            if (data.message && data.message !== 'cancelled_import') {
                // the message explains the error, the detail is on demand
                toast(
                    <ErrorWithDetail
                        // the red of the toast already says it is an error
                        message={translate(data.message)}
                        detail={[data.apiMessage, data.detail]
                            .filter(Boolean)
                            .join('\n\n')}
                        toggle="link"
                    />,
                    { type: 'error' },
                );
            }
            // a several files import: the files that were not imported, why on demand
            if (data.success && data.skippedFiles?.length) {
                toast(
                    <ErrorWithDetail
                        message={translate('import_files_skipped', {
                            names: data.skippedFiles
                                .map(({ name }: { name: string }) => name)
                                .join(', '),
                        })}
                        detail={data.skippedFiles
                            .map(({ name, code, apiMessage, detail }: any) =>
                                [
                                    `${name} : ${translate(code)}`,
                                    apiMessage,
                                    detail,
                                ]
                                    .filter(Boolean)
                                    .join('\n'),
                            )
                            .join('\n\n')}
                        toggle="link"
                    />,
                    { type: 'warning' },
                );
            }
            if (data.message === 'cancelled_import') {
                loadParsingResult();
                setHasLoadedParsingResult(false);
                toast(translate('cancelled_import'), {
                    type: 'success',
                });
            }
        });

        socket.on(`${dbName}_${tenant}-enricher`, (data) => {
            loadEnrichments();
            if (!data.isEnriching) {
                // @ts-expect-error TS2554
                setProgress();
            }
            if (data.message && data.message !== 'cancelled_enricher') {
                toast(`${translate('error')} : ${data.message}`, {
                    type: 'error',
                });
            }
            if (data.message === 'cancelled_enricher') {
                toast(translate('cancelled_enricher'), {
                    type: 'success',
                });
            }
        });

        socket.on(`${dbName}_${tenant}-precomputer`, (data) => {
            loadPrecomputed();
            if (!data.isPrecomputing) {
                // @ts-expect-error TS2554
                setProgress();
            }
            if (data.message && data.message !== 'cancelled_precomputer') {
                toast(`${translate('error')} : ${data.message}`, {
                    type: 'error',
                });
            }
            if (data.message === 'cancelled_precomputer') {
                toast(translate('cancelled_precomputer'), {
                    type: 'success',
                });
            }
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    useEffect(() => {
        if (
            progress &&
            // @ts-expect-error TS2339
            progress.status === ProgressStatus.SAVING_DATASET &&
            // @ts-expect-error TS2339
            progress.progress > 0 &&
            !hasLoadedParsingResult
        ) {
            loadParsingResult();
            setHasLoadedParsingResult(true);
        }
    }, [progress, hasLoadedParsingResult, loadParsingResult]);

    const current = (progress ?? {}) as {
        type?: string;
        label?: string;
        status?: string;
        subLabel?: string;
        progress?: number;
        target?: number;
        isJobProgress?: boolean;
        isJobError?: boolean;
    };
    const isShown =
        !!progress && !!(current.isJobProgress || current.isJobError);
    const percent =
        current.progress && current.target
            ? Math.round((current.progress / current.target) * 100)
            : null;
    const canCancel =
        current.status !== ProgressStatus.UPLOADING_DATASET &&
        current.type !== 'precomputer';
    const title = current.label || current.status;

    return (
        <>
            {isShown && (
                <ButtonBase
                    aria-label="job-progress"
                    aria-haspopup="dialog"
                    aria-expanded={!!detailAnchor}
                    title={translate('job_details')}
                    onClick={(event) => setDetailAnchor(event.currentTarget)}
                    className="progress-container"
                    sx={{
                        gap: 0.75,
                        px: 1.25,
                        py: 0.5,
                        borderRadius: 4,
                        fontSize: 12,
                        whiteSpace: 'nowrap',
                        maxWidth: { xs: 150, sm: 260 },
                        color: current.isJobError
                            ? 'error.main'
                            : 'secondary.dark',
                        backgroundColor: current.isJobError
                            ? 'rgba(244, 67, 54, .1)'
                            : 'rgba(244, 128, 34, .12)',
                    }}
                >
                    {current.isJobError ? (
                        <Warning fontSize="small" />
                    ) : (
                        // always turning: the job is alive, the percentage is
                        // next to it (a ring at a few % looked frozen)
                        <CircularProgress
                            color="inherit"
                            size={16}
                            thickness={5}
                        />
                    )}
                    {title && (
                        <Box
                            component="b"
                            sx={{
                                fontWeight: 500,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {translate(title)}
                        </Box>
                    )}
                    {percent !== null && <span>{percent} %</span>}
                </ButtonBase>
            )}
            <Popover
                open={isShown && !!detailAnchor}
                anchorEl={detailAnchor}
                onClose={() => setDetailAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                slotProps={{ paper: { sx: { width: 300, p: 1.5, mt: 1 } } }}
            >
                <Stack gap={1}>
                    {title && (
                        <Typography sx={{ fontWeight: 500, fontSize: 14 }}>
                            {translate(title)}
                        </Typography>
                    )}
                    {current.type === 'publisher' && current.status && (
                        <Typography variant="caption" title={current.status}>
                            {translate(current.status)}
                        </Typography>
                    )}
                    {(current.type === 'enricher' ||
                        current.type === 'precomputer') && (
                        <Typography variant="caption">
                            {current.subLabel}
                        </Typography>
                    )}
                    {current.status === ProgressStatus.SAVING_DATASET &&
                        current.subLabel && (
                            <Typography variant="caption">
                                {`${current.progress} ${translate(
                                    current.subLabel,
                                )}`}
                            </Typography>
                        )}
                    {percent !== null && (
                        <LinearProgress variant="determinate" value={percent} />
                    )}
                    {canCancel && (
                        <Button
                            color="error"
                            variant="outlined"
                            startIcon={<Cancel />}
                            onClick={() => setIsCancelDialogOpen(true)}
                            sx={{ alignSelf: 'flex-end' }}
                        >
                            {translate('cancel')}
                        </Button>
                    )}
                </Stack>
            </Popover>
            {progress && (
                <CancelProcessDialog
                    isOpen={isCancelDialogOpen}
                    // @ts-expect-error TS2339
                    title={getTitle(progress?.type)}
                    // @ts-expect-error TS2339
                    content={getContent(progress?.type)}
                    onCancel={() => {
                        setIsCancelDialogOpen(false);
                    }}
                    onConfirm={() => {
                        if (!progress) {
                            return;
                        }
                        // @ts-expect-error TS2339
                        jobsApi.cancelJob(progress.type, progress.subLabel);
                        // @ts-expect-error TS2339
                        if (progress.type === 'publisher') {
                            handleCancelPublication();
                            // @ts-expect-error TS2554
                            setProgress();
                        }
                        setIsCancelDialogOpen(false);
                        setDetailAnchor(null);
                    }}
                />
            )}
        </>
    );
};

// @ts-expect-error TS7006
const getTitle = (type) => {
    switch (type) {
        case 'publisher':
            return 'cancelPublicationTitle';
        case 'precomputer':
            return 'cancelPrecomputerTitle';
        case 'enricher':
            return 'cancelEnrichmentTitle';
        default:
            return 'cancelImportTitle';
    }
};

// @ts-expect-error TS7006
const getContent = (type) => {
    switch (type) {
        case 'publisher':
            return 'cancelPublicationContent';
        case 'precomputer':
            return 'cancelPrecomputerContent';
        case 'enricher':
            return 'cancelEnrichmentContent';
        default:
            return 'cancelImportContent';
    }
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
});
const mapDispatchToProps = {
    handlePublishSuccess: () => publishSuccess(),
    // @ts-expect-error TS7006
    handlePublishError: (error) => publishError(error),
    handleCancelPublication: () => publicationCleared(),
    loadParsingResult,
    importFinished,
    handleRepublish: () => {
        clearPublished();
        publish();
    },
    finishProgress,
    loadEnrichments,
    loadPrecomputed,
};
export default connect(
    mapStateToProps,
    mapDispatchToProps,
)(JobProgressComponent);
