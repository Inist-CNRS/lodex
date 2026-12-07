import DeleteIcon from '@mui/icons-material/Delete';
import { Button } from '@mui/material';
import { useEffect, useState } from 'react';

import { useGridApiContext } from '@mui/x-data-grid';
import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import datasetApi from '../api/dataset';

interface DeleteFilteredButtonProps {
    filter: object;
    // the rows matching the filter, as the server counts them: the grid's
    // own count does not drop to 0 when no row matches
    rowCount: number;
    reloadDataset(...args: unknown[]): unknown;
}

export function DeleteFilteredButton({
    filter,
    rowCount,
    reloadDataset,
}: DeleteFilteredButtonProps) {
    const apiRef = useGridApiContext();

    const { translate } = useTranslate();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // the grid gives a new filter object when its panel closes: close the
    // confirmation only when the filter itself changes
    const { columnField, operatorValue, value } = filter as {
        columnField?: string;
        operatorValue?: string;
        value?: unknown;
    };
    useEffect(() => {
        setIsModalOpen(false);
    }, [columnField, operatorValue, value]);

    const handleButtonClick = () => {
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        if (isLoading) {
            return false;
        }

        setIsModalOpen(false);
    };

    const handleDelete = async () => {
        setIsLoading(true);
        const res = await datasetApi.deleteFilteredDatasetRows(filter);

        if (res.status === 'deleted') {
            toast(translate('parsing_delete_rows_success'), {
                type: 'success',
            });
            apiRef.current.setFilterModel({
                items: [],
                // @ts-expect-error TS2322
                linkOperator: 'and',
            });
            reloadDataset();
            handleCloseModal();
            setIsLoading(false);
        } else {
            toast(translate('parsing_delete_rows_error'), {
                type: 'error',
            });
        }
        setIsLoading(false);
        handleCloseModal();
    };

    // @ts-expect-error TS2339
    if (filter.value === undefined || rowCount === 0) {
        return null;
    }

    return (
        <>
            <Button
                onClick={handleButtonClick}
                color="error"
                startIcon={<DeleteIcon />}
                size="small"
            >
                {translate('parsing_delete_filtered_button_label')}
            </Button>
            <ConfirmPopup
                isOpen={isModalOpen}
                cancelLabel={translate('cancel')}
                confirmLabel={translate('delete')}
                title={translate('parsing_delete_filtered_modal_title')}
                onCancel={handleCloseModal}
                onConfirm={handleDelete}
                isLoading={isLoading}
            />
        </>
    );
}
