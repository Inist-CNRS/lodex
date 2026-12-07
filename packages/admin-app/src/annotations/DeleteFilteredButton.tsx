import DeleteIcon from '@mui/icons-material/Delete';
import { Button } from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    gridFilterModelSelector,
    useGridApiContext,
    useGridSelector,
} from '@mui/x-data-grid';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useDeleteFilteredAnnotation } from './hooks/useDeleteFilteredAnnotation';

// the server count: the grid syncs its own after the list renders, and its
// toolbar does not render again then
type DeleteFilteredButtonProps = { rowCount: number };

export function DeleteFilteredButton({ rowCount }: DeleteFilteredButtonProps) {
    const { translate } = useTranslate();
    const { mutateAsync, isLoading } = useDeleteFilteredAnnotation();

    const apiRef = useGridApiContext();
    const filters = useGridSelector(apiRef, gridFilterModelSelector);

    const filter = useMemo(() => {
        return filters?.items?.at(0);
    }, [filters]);

    const [isModalOpen, setIsModalOpen] = useState(false);

    // the grid gives a new filter object when its panel closes: close the
    // confirmation only when the filter itself changes
    useEffect(() => {
        setIsModalOpen(false);
    }, [filter?.columnField, filter?.operatorValue, filter?.value]);

    const handleButtonClick = useCallback(() => {
        setIsModalOpen(true);
    }, []);

    const handleCloseModal = useCallback(() => {
        if (isLoading) {
            return;
        }

        setIsModalOpen(false);
    }, [isLoading]);

    const handleDelete = useCallback(async () => {
        try {
            // @ts-expect-error TS2345
            await mutateAsync({
                filterBy: filter?.columnField,
                filterOperator: filter?.operatorValue,
                filterValue: filter?.value,
            });

            apiRef.current.setFilterModel({
                items: [],
                // @ts-expect-error TS2322
                linkOperator: 'and',
            });
        } finally {
            setIsModalOpen(false);
        }
    }, [filter, mutateAsync, apiRef]);

    if (!filter?.value || rowCount === 0) {
        return null;
    }

    return (
        <>
            <Button
                onClick={handleButtonClick}
                variant="outlined"
                startIcon={<DeleteIcon />}
                color="error"
                size="small"
            >
                {translate('annotation_delete_filtered_button_label')}
            </Button>
            <ConfirmPopup
                isOpen={isModalOpen}
                cancelLabel={translate('cancel')}
                confirmLabel={translate('delete')}
                title={translate('annotation_delete_filtered_modal_title')}
                onCancel={handleCloseModal}
                onConfirm={handleDelete}
                isLoading={isLoading}
            />
        </>
    );
}
