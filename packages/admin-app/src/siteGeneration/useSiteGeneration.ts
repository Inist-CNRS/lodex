import { useCallback, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import {
    DEFAULT_TENANT,
    isSiteGenerationActive,
    ProgressStatus,
    type SiteGenerationView,
} from '@lodex/common';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';
import {
    getSiteGeneration,
    relaunchSiteGeneration,
    stopSiteGeneration,
} from '../api/siteGeneration';

export const SITE_GENERATION_QUERY_KEY = ['site-generation'];
const REFETCH_INTERVAL = 5_000;
const UNAUTHORIZED_CODES = [401, 403];

const isUnauthorized = (error: unknown) =>
    UNAUTHORIZED_CODES.includes((error as { code?: number } | null)?.code ?? 0);

// An ongoing generation changes by itself, and a failed or missing fetch must
// not leave an admin without the generation's progress. A refused session
// stops the polling: a login changes the query key and fetches again.
export const getRefetchInterval = (
    data: { generation: SiteGenerationView | null } | undefined,
    query: { state: { status: string; error: unknown } },
): number | false => {
    if (isUnauthorized(query.state.error)) {
        return false;
    }
    if (!data || query.state.status === 'error') {
        return REFETCH_INTERVAL;
    }
    // a stopping generation ends once its job is done
    return isSiteGenerationActive(data.generation?.status)
        ? REFETCH_INTERVAL
        : false;
};

// Client state shared by every view through the query cache: never fetched,
// set with setQueryData. Not under SITE_GENERATION_QUERY_KEY, whose
// invalidations must not reach it.
const HELD_GENERATION_QUERY_KEY = ['held-site-generation'];
const JOB_PROGRESS_QUERY_KEY = ['site-generation-job-progress'];

const useClientState = <T>(queryKey: string[]) =>
    useQuery<T | null>({
        queryKey,
        queryFn: () => null,
        initialData: null,
        staleTime: Infinity,
    }).data;

// the job in progress (import, enricher, precomputer, publisher), as in the
// app bar, null otherwise: progress out of target (rows, documents, percent)
export type JobProgress = {
    type: string;
    status: string;
    progress: number;
    target?: number;
};

export const useJobProgress = () =>
    useClientState<JobProgress>(JOB_PROGRESS_QUERY_KEY);

// the import in progress, null otherwise
export type ImportProgress = { status: string; lines: number };

export const useImportProgress = (): ImportProgress | null => {
    const job = useJobProgress();
    return job?.type === 'import'
        ? { status: job.status, lines: job.progress }
        : null;
};

// The server pushes the generation on every change: the dialog does not wait
// for its next poll, which a task blocking the server would delay (the app
// bar, pushed as well, would then be ahead of it). Mounted once in the app:
// the views read the job in progress with useJobProgress.
export const useSiteGenerationPush = () => {
    const queryClient = useQueryClient();
    const isAdmin: boolean = useSelector(fromUser.isAdmin);
    useEffect(() => {
        const setJobProgress = (progress: JobProgress | null) =>
            queryClient.setQueryData(JOB_PROGRESS_QUERY_KEY, progress);
        if (!isAdmin) {
            return;
        }
        const socket = io();
        const tenant = sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;
        const dbName = sessionStorage.getItem('lodex-dbName');
        socket.on(
            `${dbName}_${tenant}-site-generation`,
            (data: { generation: SiteGenerationView | null }) => {
                queryClient.setQueryData(
                    [...SITE_GENERATION_QUERY_KEY, true],
                    data,
                );
            },
        );
        // a progress missed while disconnected must not stay on screen: the
        // next one comes after the reconnection
        socket.on('connect', () => setJobProgress(null));
        socket.on(
            `${dbName}_${tenant}-progress`,
            (data: {
                type?: string;
                status?: string;
                progress?: number;
                target?: number;
            }) => {
                setJobProgress(
                    data.type &&
                        data.status &&
                        data.status !== ProgressStatus.PENDING
                        ? {
                              type: data.type,
                              status: data.status,
                              progress: data.progress ?? 0,
                              target: data.target,
                          }
                        : null,
                );
            },
        );
        return () => {
            socket.disconnect();
        };
    }, [isAdmin, queryClient]);
};

export const useSiteGeneration = () => {
    const queryClient = useQueryClient();
    // the route needs an admin: the query only runs once one is logged in,
    // and a login (or logout) changes its key
    const isAdmin: boolean = useSelector(fromUser.isAdmin);
    const { data, error } = useQuery({
        queryKey: [...SITE_GENERATION_QUERY_KEY, isAdmin],
        queryFn: getSiteGeneration,
        enabled: isAdmin,
        retry: (failureCount, error) =>
            !isUnauthorized(error) && failureCount < 3,
        refetchInterval: getRefetchInterval,
    });

    const onSettled = () =>
        queryClient.invalidateQueries({ queryKey: SITE_GENERATION_QUERY_KEY });
    const relaunchMutation = useMutation({
        mutationFn: relaunchSiteGeneration,
        onSettled,
    });
    const stopMutation = useMutation({
        mutationFn: stopSiteGeneration,
        onSettled,
    });
    // A retried data import is stopped (pushed at once) long before the
    // relaunch answers, once the failed import is dropped: every view (the
    // wizard page, the app's dialog) keeps the generation held until then,
    // or the instance would look done with the failed rows still there.
    const heldGeneration = useClientState<SiteGenerationView>(
        HELD_GENERATION_QUERY_KEY,
    );
    const hold = useCallback(
        (generation?: SiteGenerationView) =>
            queryClient.setQueryData(
                HELD_GENERATION_QUERY_KEY,
                generation ?? null,
            ),
        [queryClient],
    );

    return {
        // an expired session must not leave a frozen progress on screen
        generation:
            isAdmin && !isUnauthorized(error)
                ? heldGeneration ?? data?.generation
                : undefined,
        // the query answered, or failed: a failed one is not waited for
        isSettled: data !== undefined || !!error,
        hold,
        relaunch: () => relaunchMutation.mutateAsync(),
        stop: () => stopMutation.mutateAsync(),
        isActing: relaunchMutation.isLoading || stopMutation.isLoading,
        isStopping: stopMutation.isLoading,
    };
};
