import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { IconButton, Stack, Tooltip, Typography } from '@mui/material';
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

// The label of an input with its "?", in the look of the stacked labels
// (stackedFieldsSx): the "?" stays out of the <label>, a button can't be in it
export const LabelWithHelp = ({
    id,
    htmlFor,
    label,
    help,
}: {
    id?: string;
    htmlFor?: string;
    label: ReactNode;
    help: ReactNode;
}) => (
    <Stack direction="row" alignItems="center" gap={0.5} mb={0.375}>
        <Typography
            component="label"
            id={id}
            htmlFor={htmlFor}
            sx={{ fontSize: 14, lineHeight: 1.4, color: 'text.secondary' }}
        >
            {label}
        </Typography>
        <HelpTip>{help}</HelpTip>
    </Stack>
);
