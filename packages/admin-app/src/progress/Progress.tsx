import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { useEffect, useId, useRef, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    LinearProgress,
    Stack,
    Typography,
} from '@mui/material';
import { connect } from 'react-redux';
import compose from 'recompose/compose';

import { fromProgress } from '../selectors';
import { clearProgress } from './reducer';
import { DEFAULT_TENANT, ProgressStatus } from '@lodex/common';
import { io } from 'socket.io-client';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import fetch from '@lodex/frontend-common/fetch/fetch';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';

type ProgressTextProps = {
    progress?: number;
    target?: number | null;
    symbol?: string;
    label?: string;
};

// "1 200 / 3 400 lignes" on the left, "35 %" on the right
const ProgressText = ({
    progress,
    target,
    symbol,
    label,
}: ProgressTextProps) => {
    const { translate, locale } = useTranslate();
    if (!progress) {
        return null;
    }
    const format = (value: number) => value.toLocaleString(locale);
    const text = [
        format(progress),
        target ? `/ ${format(target)}` : '',
        symbol ?? '',
        label ? translate(label) : '',
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <Stack
            direction="row"
            justifyContent="space-between"
            gap={2}
            sx={{ fontSize: 16, color: 'text.secondary' }}
        >
            <span>{text}</span>
            {/* a progress already in percent says it once */}
            {target && symbol !== '%' ? (
                <span>{Math.round((progress / target) * 100)} %</span>
            ) : null}
        </Stack>
    );
};

interface ProgressComponentProps {
    progress: {
        status: string;
        target?: number | null;
        progress?: number;
        symbol?: string;
        label?: string;
        isBackground?: boolean;
        error?: boolean;
    };
    clearProgress(...args: unknown[]): unknown;
    // set when logged in
    progressRequest?: { url: string } | null;
    p?: unknown;
}

export const ProgressComponent = (props: ProgressComponentProps) => {
    const { translate } = useTranslate();
    const { clearProgress, progress, progressRequest } = props;

    const titleId = useId();
    const [updatedProgress, setUpdatedProgress] = useState(progress);
    const isOpen =
        updatedProgress.status !== ProgressStatus.PENDING &&
        !updatedProgress.isBackground;

    const socketEventCount = useRef(0);
    const [connectionCount, setConnectionCount] = useState(0);

    // @ts-expect-error TS2345
    useEffect(() => {
        const socket = io();
        const tenant = sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;
        const dbName = sessionStorage.getItem('lodex-dbName');
        // the server prefixes every room with the database name
        socket.on(`${dbName}_${tenant}-progress`, (data) => {
            socketEventCount.current++;
            setUpdatedProgress(data);
        });
        // an event sent while disconnected is lost: read the progress again
        socket.on('connect', () => setConnectionCount((count) => count + 1));
        return () => socket.disconnect();
    }, []);

    // the socket only tells what changes: a job already running when the page
    // loads (or after a new login) would stay hidden until its next event
    const isLoggedIn = !!progressRequest;
    useEffect(() => {
        if (!progressRequest) {
            return;
        }
        let isStale = false;
        const eventCount = socketEventCount.current;
        fetch(progressRequest).then(
            // @ts-expect-error TS7031
            ({ response }) => {
                // a socket event received meanwhile is newer
                if (
                    response &&
                    !isStale &&
                    eventCount === socketEventCount.current
                ) {
                    setUpdatedProgress(response);
                }
            },
        );
        return () => {
            isStale = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoggedIn, connectionCount]);

    const handleClose = () => {
        // the dialog shows the progress of the socket, not of the store
        setUpdatedProgress({ status: ProgressStatus.PENDING });
        clearProgress();
    };

    const { error, target } = updatedProgress;
    const current = updatedProgress.progress;

    // not closable while the job runs: it blocks the admin
    return (
        <Dialog
            open={isOpen}
            onClose={error ? handleClose : undefined}
            maxWidth="xs"
            fullWidth
            aria-labelledby={titleId}
            PaperProps={{ sx: { borderRadius: 3 } }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
            >
                {error ? (
                    <ErrorOutlineIcon color="error" />
                ) : (
                    <CircularProgress size={18} thickness={5} aria-hidden />
                )}
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ fontSize: 18, fontWeight: 600 }}
                >
                    {translate(updatedProgress.status)}
                </Typography>
            </Stack>
            <Box className="progress" sx={{ p: 2, display: 'grid', gap: 1 }}>
                {error ? (
                    <Alert severity="error">
                        {translate('progress_error')}
                    </Alert>
                ) : (
                    <>
                        <LinearProgress
                            aria-labelledby={titleId}
                            variant={target ? 'determinate' : 'indeterminate'}
                            value={
                                current && target ? (current / target) * 100 : 0
                            }
                            sx={{ height: 6, borderRadius: 3 }}
                        />
                        <ProgressText {...updatedProgress} />
                    </>
                )}
            </Box>
            {error && (
                <Stack
                    direction="row"
                    justifyContent="flex-end"
                    sx={{
                        px: 2,
                        py: 1.25,
                        borderTop: 1,
                        borderColor: 'divider',
                    }}
                >
                    <Button variant="contained" onClick={handleClose}>
                        {translate('progress_close')}
                    </Button>
                </Stack>
            )}
        </Dialog>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    progress: fromProgress.getProgress(state),
    progressRequest: fromUser.getToken(state)
        ? fromUser.getProgressRequest(state)
        : null,
});

const mapDispatchToProps = {
    clearProgress,
};

export const Progress = compose(
    connect(mapStateToProps, mapDispatchToProps),
    // @ts-expect-error TS2345
)(ProgressComponent);
