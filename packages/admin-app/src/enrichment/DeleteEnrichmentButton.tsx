import { useState } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import { Button, Tooltip } from '@mui/material';
import { deleteEnrichment } from '../api/enrichment';
import { toast } from 'react-toastify';
import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type DeleteEnrichmentButtonProps = {
    disabled?: boolean;
    id: string;
    onDeleteStart: () => void;
    onDeleteEnd: () => void;
    history: {
        push: (path: string) => void;
    };
};

export function DeleteEnrichmentButton({
    disabled,
    onDeleteStart,
    onDeleteEnd,
    id,
    history,
}: DeleteEnrichmentButtonProps) {
    const { translate } = useTranslate();
    const [isConfirmPopupOpen, setIsConfirmPopupOpen] = useState(false);
    const handleDeleteEnrichment = async () => {
        onDeleteStart();
        const res = await deleteEnrichment(id);
        if (res.response) {
            toast(translate('enrichment_deleted_success'), {
                type: 'success',
            });
            history.push('/data/enrichment');
        } else {
            toast(`${res.error}`, {
                type: 'error',
            });
        }
        onDeleteEnd();
    };
    return (
        <>
            <Tooltip title={translate('delete')}>
                <span>
                    <Button
                        color="inherit"
                        variant="outlined"
                        size="small"
                        aria-label={translate('delete')}
                        onClick={() => setIsConfirmPopupOpen(true)}
                        disabled={disabled}
                        // neutral, as the other actions; the bin in red
                        sx={{
                            minWidth: 0,
                            px: 0.75,
                            borderColor: 'divider',
                        }}
                    >
                        <DeleteIcon
                            fontSize="small"
                            color={disabled ? 'disabled' : 'error'}
                        />
                    </Button>
                </span>
            </Tooltip>
            <ConfirmPopup
                cancelLabel={translate('Cancel')}
                confirmLabel={translate('Accept')}
                title={translate('confirm_enrichment_deletion_title')}
                description={translate(
                    'confirm_enrichment_deletion_description',
                )}
                isOpen={isConfirmPopupOpen}
                onCancel={() => {
                    setIsConfirmPopupOpen(false);
                }}
                onConfirm={() => {
                    handleDeleteEnrichment();
                    setIsConfirmPopupOpen(false);
                }}
            />
        </>
    );
}
