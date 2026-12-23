import { ConfirmPopup } from '@lodex/frontend-common/components/ConfirmPopup';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import DeleteIcon from '@mui/icons-material/Delete';
import { Button, Tooltip } from '@mui/material';
import { useState } from 'react';
import { ICON_ONLY_BUTTON_CLASS } from './topBarActionsSx';

type DeleteButtonProps = {
    onConfirm(): void;
    disabled?: boolean;
    // of the confirmation dialog
    confirmTitle: string;
    confirmDescription?: string;
};

// A bin next to the other actions of a page header, confirmed in a dialog
export const DeleteButton = ({
    onConfirm,
    disabled = false,
    confirmTitle,
    confirmDescription,
}: DeleteButtonProps) => {
    const { translate } = useTranslate();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    return (
        <>
            <Tooltip title={translate('delete')}>
                <span>
                    <Button
                        color="inherit"
                        variant="outlined"
                        size="small"
                        aria-label={translate('delete')}
                        // an icon alone: the top bars keep its narrow padding
                        className={ICON_ONLY_BUTTON_CLASS}
                        onClick={() => setIsConfirmOpen(true)}
                        disabled={disabled}
                        // neutral, as the other actions, the bin included
                        sx={{ minWidth: 0, px: 0.75, borderColor: 'divider' }}
                    >
                        <DeleteIcon
                            fontSize="small"
                            color={disabled ? 'disabled' : 'action'}
                        />
                    </Button>
                </span>
            </Tooltip>
            <ConfirmPopup
                cancelLabel={translate('Cancel')}
                confirmLabel={translate('Accept')}
                title={confirmTitle}
                description={confirmDescription}
                isOpen={isConfirmOpen}
                onCancel={() => setIsConfirmOpen(false)}
                onConfirm={() => {
                    setIsConfirmOpen(false);
                    onConfirm();
                }}
            />
        </>
    );
};
