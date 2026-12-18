import { Chip, type ChipProps } from '@mui/material';
import { useEffect, useState } from 'react';
import { getLocale, type TaskStatusType } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getPrecomputedStatusConfig } from './precomputedStatusConfig';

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

type StatusChipProps = {
    label: string;
    color?: ChipProps['color'];
    startedAt?: string | null;
    sx?: object;
};

export const StatusChip = ({
    label,
    color,
    startedAt,
    sx,
}: StatusChipProps) => {
    const [spentTime, setSpentTime] = useState(
        startedAt ? getDisplayTimeStartedAt(startedAt) : '',
    );
    useEffect(() => {
        if (!startedAt) return;
        setSpentTime(getDisplayTimeStartedAt(startedAt));
        const interval = setInterval(() => {
            setSpentTime(getDisplayTimeStartedAt(startedAt));
        }, 59000);
        return () => clearInterval(interval);
    }, [startedAt]);
    const finalLabel = `${label}${startedAt ? ` (${spentTime})` : ''}`;
    return <Chip component="span" label={finalLabel} color={color} sx={sx} />;
};

type PrecomputedStatusProps = {
    status: TaskStatusType | undefined | '';
    startedAt?: string | null;
};

export const PrecomputedStatus = ({
    status,
    startedAt = null,
}: PrecomputedStatusProps) => {
    const { translate } = useTranslate();
    const { label, color, sx, showStartedAt } =
        getPrecomputedStatusConfig(status);
    return (
        <StatusChip
            label={translate(label)}
            color={color}
            sx={sx}
            startedAt={showStartedAt ? startedAt : null}
        />
    );
};
