import {
    Button,
    Dialog,
    DialogTitle,
    DialogActions,
    DialogContent,
} from '@mui/material';
import CancelButton from '@lodex/frontend-common/components/CancelButton';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useState } from 'react';

export const DeleteSubresourceButton = ({
    onClick,
}: {
    onClick: () => void;
}) => {
    const { translate } = useTranslate();
    const [showDeletePopup, setShowDeletePopup] = useState<boolean>(false);
    return (
        <>
            <Button
                variant="outlined"
                color="error"
                onClick={() => setShowDeletePopup(true)}
            >
                {translate('delete')}
            </Button>
            {showDeletePopup && (
                <Dialog open onClose={() => setShowDeletePopup(false)}>
                    <DialogTitle>
                        {translate('confirm_delete_subresource')}
                    </DialogTitle>
                    <DialogContent>
                        {translate('confirm_delete_subresource_details')}
                    </DialogContent>
                    <DialogActions>
                        <CancelButton onClick={() => setShowDeletePopup(false)}>
                            {translate('cancel')}
                        </CancelButton>
                        <Button
                            color="error"
                            variant="contained"
                            onClick={onClick}
                        >
                            {translate('delete')}
                        </Button>
                    </DialogActions>
                </Dialog>
            )}
        </>
    );
};
