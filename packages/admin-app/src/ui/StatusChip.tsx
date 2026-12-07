import { labelByStatus, TaskStatus, type TaskStatusType } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { Chip, type ChipProps } from '@mui/material';

type Status = TaskStatusType | '' | null | undefined;

const colorByStatus: Record<TaskStatusType | '', ChipProps['color']> = {
    [TaskStatus.PENDING]: 'warning',
    [TaskStatus.IN_PROGRESS]: 'info',
    [TaskStatus.ON_HOLD]: 'info',
    [TaskStatus.PAUSED]: 'info',
    [TaskStatus.FINISHED]: 'success',
    [TaskStatus.CANCELED]: 'warning',
    [TaskStatus.ERROR]: 'error',
    '': 'default',
};

type StatusChipProps = {
    status: Status;
    // appended to the label, e.g. the elapsed time of a running task
    detail?: string;
    // instead of the label of the status, e.g. the precomputed ones
    label?: string;
};

// Status of an enrichment or a precomputed task
export const StatusChip = ({
    status,
    detail,
    label: customLabel,
}: StatusChipProps) => {
    const { translate } = useTranslate();
    const key = status ?? '';
    const label = customLabel ?? translate(labelByStatus[key]);
    return (
        <Chip
            component="span"
            size="small"
            color={colorByStatus[key]}
            label={detail ? `${label} (${detail})` : label}
        />
    );
};
