import type { ChangeEvent } from 'react';
import { MenuItem, TextField } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import { LOAD_MORE_MODES, type LoadMoreMode } from './types';

interface LoadMoreModeSelectProps {
    value?: LoadMoreMode;
    onChange(event: ChangeEvent<HTMLInputElement>): void;
}

export const LoadMoreModeSelect = ({
    value,
    onChange,
}: LoadMoreModeSelectProps) => {
    const { translate } = useTranslate();
    return (
        <TextField
            fullWidth
            select
            label={translate('load_more_mode')}
            onChange={onChange}
            value={value ?? 'button'}
        >
            {LOAD_MORE_MODES.map((mode) => (
                <MenuItem key={mode} value={mode}>
                    {translate(`load_more_mode_${mode}`)}
                </MenuItem>
            ))}
        </TextField>
    );
};
