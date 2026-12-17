import type { ChipProps } from '@mui/material';
import type { TaskStatusType } from '@lodex/common';

type PrecomputedStatusConfig = {
    // translation key
    label: string;
    color?: ChipProps['color'];
    sx?: object;
    // the chip shows for how long the precomputation has been in this status
    showStartedAt?: boolean;
};

// the chip of each status, the same on the precomputed page and in the
// precomputation picker and selector of the data page
export const precomputedStatusConfig: Record<
    TaskStatusType | '',
    PrecomputedStatusConfig
> = {
    PENDING: {
        label: 'precomputed_status_pending',
        color: 'warning',
        showStartedAt: true,
    },
    IN_PROGRESS: {
        label: 'precomputed_status_running',
        color: 'info',
        showStartedAt: true,
    },
    PAUSED: { label: 'precomputed_status_paused', color: 'info' },
    FINISHED: { label: 'precomputed_status_done', color: 'success' },
    ERROR: { label: 'precomputed_status_error', color: 'error' },
    CANCELED: { label: 'precomputed_status_canceled', color: 'warning' },
    ON_HOLD: {
        label: 'precomputed_status_hold',
        sx: { backgroundColor: '#539CE1', color: '#fff' },
        showStartedAt: true,
    },
    '': {
        label: 'precomputed_status_not_started',
        sx: { backgroundColor: 'neutral' },
    },
};

// an unknown or missing status reads as not started
export const getPrecomputedStatusConfig = (
    status: TaskStatusType | undefined | '',
): PrecomputedStatusConfig =>
    precomputedStatusConfig[status ?? ''] ?? precomputedStatusConfig[''];
