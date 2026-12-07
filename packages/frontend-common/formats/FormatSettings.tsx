import { Alert, Stack } from '@mui/material';
import isEqual from 'lodash/isEqual';
import type { ControllerRenderProps } from 'react-hook-form';
import { useTranslate } from '../i18n/I18NContext';
import merge from '../utils/merge';
import {
    getAdminComponent,
    getFormatInitialArgs,
    getIsValidArgs,
} from './getFormat';

type Format = { name: string; args?: object } | null | undefined;

// The args of a format, completed by the initial args it got since it was saved
export const getFormatArgs = (format: { name: string; args?: object }) =>
    merge(getFormatInitialArgs(format.name), format.args);

// false when the settings of the format can't be saved
export const isValidFormat = (format: Format) =>
    !format?.name || getIsValidArgs(format.name, getFormatArgs(format));

// The settings of the chosen format, edited in the form: its save and cancel
// buttons apply them
const FormatSettings = ({ field }: { field: ControllerRenderProps }) => {
    const { translate } = useTranslate();
    const format = field.value as Format;
    if (!format?.name) {
        return null;
    }
    const args = getFormatArgs(format);
    const AdminComponent = getAdminComponent(format.name);

    return (
        <Stack id="format-settings" gap={1.5} sx={{ mt: 1.5 }}>
            {/* 
            // @ts-expect-error TS2739 */}
            <AdminComponent
                args={args}
                format={format.name}
                onChange={(newArgs: object) => {
                    // some settings send their args as they mount
                    if (!isEqual(newArgs, args)) {
                        field.onChange({ name: format.name, args: newArgs });
                    }
                }}
            />
            {!isValidFormat(format) && (
                <Alert severity="error" sx={{ mt: 1.5 }}>
                    {translate('format_invalid_settings')}
                </Alert>
            )}
        </Stack>
    );
};

export default FormatSettings;
