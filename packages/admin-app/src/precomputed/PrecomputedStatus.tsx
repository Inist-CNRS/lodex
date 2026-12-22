import { getLocale, TaskStatus, type TaskStatusType } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useEffect, useState } from 'react';
import { StatusChip } from '../ui';

function getDisplayTimeStartedAt(startedAt: string) {
    if (!startedAt) {
        return;
    }

    const now = new Date();
    const startedAtDate = new Date(startedAt);
    const diff = now.getTime() - startedAtDate.getTime();

    const diffInMinutes = Math.floor(diff / 60000);
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    const relativeTime = new Intl.RelativeTimeFormat(getLocale(), {
        numeric: 'auto',
    });
    let timeSinceStarted = '';

    if (diffInHours < 1) {
        timeSinceStarted = relativeTime.format(-diffInMinutes, 'minute');
    } else if (diffInDays < 1) {
        timeSinceStarted = relativeTime.format(-diffInHours, 'hour');
    } else {
        timeSinceStarted = relativeTime.format(-diffInDays, 'day');
    }
    return timeSinceStarted;
}

// Time since the task started, refreshed every 59 s
const useElapsedTime = (startedAt?: string | null) => {
    const [elapsed, setElapsed] = useState(
        startedAt ? getDisplayTimeStartedAt(startedAt) : undefined,
    );
    useEffect(() => {
        if (!startedAt) {
            setElapsed(undefined);
            return;
        }
        setElapsed(getDisplayTimeStartedAt(startedAt));
        const interval = setInterval(() => {
            setElapsed(getDisplayTimeStartedAt(startedAt));
        }, 59000);
        return () => clearInterval(interval);
    }, [startedAt]);
    return elapsed;
};

const labelByStatus: Record<TaskStatusType | '', string> = {
    [TaskStatus.PENDING]: 'precomputed_status_pending',
    [TaskStatus.IN_PROGRESS]: 'precomputed_status_running',
    [TaskStatus.PAUSED]: 'precomputed_status_paused',
    [TaskStatus.FINISHED]: 'precomputed_status_done',
    [TaskStatus.ERROR]: 'precomputed_status_error',
    [TaskStatus.CANCELED]: 'precomputed_status_canceled',
    [TaskStatus.ON_HOLD]: 'precomputed_status_hold',
    '': 'precomputed_status_not_started',
};

// the statuses whose elapsed time is shown
const TIMED_STATUSES: (TaskStatusType | '' | undefined)[] = [
    TaskStatus.PENDING,
    TaskStatus.IN_PROGRESS,
    TaskStatus.ON_HOLD,
];

type PrecomputedStatusProps = {
    status: TaskStatusType | undefined | '';
    startedAt?: string | null;
};

export const PrecomputedStatus = ({
    status,
    startedAt = null,
}: PrecomputedStatusProps) => {
    const { translate } = useTranslate();
    const elapsed = useElapsedTime(
        TIMED_STATUSES.includes(status) ? startedAt : null,
    );
    return (
        <StatusChip
            status={status}
            // an unknown status reads as not started
            label={translate(labelByStatus[status ?? ''] ?? labelByStatus[''])}
            detail={elapsed}
        />
    );
};
