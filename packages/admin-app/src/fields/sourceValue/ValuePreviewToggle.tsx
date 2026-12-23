import { createContext, useContext } from 'react';
import { Button } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type ValuePreviewToggle = { isOpen: boolean; toggle(): void };

// given by the field page, which shows the preview: the source inputs only
// offer to open it
export const ValuePreviewToggleContext =
    createContext<ValuePreviewToggle | null>(null);

export const ValuePreviewToggleButton = () => {
    const { translate } = useTranslate();
    const preview = useContext(ValuePreviewToggleContext);
    if (!preview) {
        return null;
    }
    return (
        <Button
            color="inherit"
            variant="outlined"
            startIcon={
                preview.isOpen ? <VisibilityOffIcon /> : <VisibilityIcon />
            }
            aria-pressed={preview.isOpen}
            onClick={preview.toggle}
            sx={{
                borderColor: 'divider',
                flexShrink: 0,
                // as high as the input beside it
                height: 56,
                whiteSpace: 'nowrap',
            }}
        >
            {translate(
                preview.isOpen ? 'hide_data_preview' : 'show_data_preview',
            )}
        </Button>
    );
};
