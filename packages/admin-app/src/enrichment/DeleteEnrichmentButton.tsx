import { deleteEnrichment } from '../api/enrichment';
import { toast } from 'react-toastify';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { DeleteButton } from '../ui';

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
        <DeleteButton
            onConfirm={handleDeleteEnrichment}
            disabled={disabled}
            confirmTitle={translate('confirm_enrichment_deletion_title')}
            confirmDescription={translate(
                'confirm_enrichment_deletion_description',
            )}
        />
    );
}
