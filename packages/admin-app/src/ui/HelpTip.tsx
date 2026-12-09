import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { IconButton, Tooltip } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// A "?" beside a title: the help text shows on hover or focus, the page stays light
export const HelpTip = ({ children }: { children: ReactNode }) => {
    const { translate } = useTranslate();
    return (
        <Tooltip title={children} describeChild placement="top" arrow>
            <IconButton
                size="small"
                aria-label={translate('help')}
                sx={{ p: 0.25, color: 'text.secondary' }}
            >
                <HelpOutlineIcon sx={{ fontSize: 18 }} />
            </IconButton>
        </Tooltip>
    );
};
