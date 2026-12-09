import { MenuItem, TextField } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import { LINES_CHOICES } from '../lines';

type LinesSelectProps = {
    id?: string;
    // no label: the field is named by ariaLabel (a form labelling its slots
    // outside their fields)
    label?: string;
    ariaLabel?: string;
    value: number;
    onChange: (lines: number) => void;
    disabled?: boolean;
};

// The most lines an information of a resource card shows, 0 for no limit.
// A select, not a number input: every change is saved at once.
export const LinesSelect = ({
    id,
    label,
    ariaLabel,
    value,
    onChange,
    disabled,
}: LinesSelectProps) => {
    const { translate } = useTranslate();
    return (
        <TextField
            id={id}
            select
            size="small"
            label={label}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            disabled={disabled}
            SelectProps={{
                SelectDisplayProps: {
                    'aria-label': ariaLabel,
                } as object,
            }}
            sx={{ minWidth: 120, flexShrink: 0 }}
        >
            {/* a value saved outside the menu (an imported model) still shows */}
            {[...new Set([...LINES_CHOICES, value])]
                .sort((a, b) => a - b)
                .map((count) => (
                    <MenuItem key={count} value={count}>
                        {count === 0
                            ? translate('lines_no_limit')
                            : translate('lines_count', {
                                  smart_count: count,
                              })}
                    </MenuItem>
                ))}
        </TextField>
    );
};
