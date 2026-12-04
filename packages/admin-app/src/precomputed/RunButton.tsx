import { TaskStatus, type TaskStatusType } from '@lodex/common';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { Button, type ButtonProps } from '@mui/material';
import { useState, type MouseEvent } from 'react';

export const RUNNABLE_STATUSES: (TaskStatusType | '' | undefined)[] = [
    undefined,
    '',
    TaskStatus.FINISHED,
    TaskStatus.ERROR,
    TaskStatus.CANCELED,
];

export const RunButton = ({
    handleLaunchPrecomputed,
    precomputedStatus,
    variant,
}: {
    handleLaunchPrecomputed: (event: MouseEvent) => void;
    precomputedStatus: TaskStatusType | undefined | '';
    variant?: ButtonProps['variant'];
}) => {
    const { translate } = useTranslate();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    // relaunching erases the results: confirmed first
    const isFinished = precomputedStatus === TaskStatus.FINISHED;

    return (
        // in the list, a click here (dialog included, a portal of the row)
        // must not open the form
        <span onClick={(event) => event.stopPropagation()}>
            <Button
                color="primary"
                size="small"
                // a finished precomputation is relaunched less often
                variant={variant ?? (isFinished ? 'outlined' : 'contained')}
                startIcon={<PlayArrowIcon />}
                onClick={(event) => {
                    event.preventDefault();
                    if (isFinished) {
                        setIsConfirmOpen(true);
                    } else {
                        handleLaunchPrecomputed(event);
                    }
                }}
                disabled={!RUNNABLE_STATUSES.includes(precomputedStatus)}
            >
                {translate('run')}
            </Button>
            <ConfirmPopup
                isOpen={isConfirmOpen}
                title={translate('precomputed_confirm_run')}
                description={translate('precomputed_confirm_run_description')}
                cancelLabel={translate('cancel')}
                confirmLabel={translate('confirm')}
                onCancel={() => setIsConfirmOpen(false)}
                onConfirm={(event) => {
                    setIsConfirmOpen(false);
                    handleLaunchPrecomputed(event as MouseEvent);
                }}
            />
        </span>
    );
};
