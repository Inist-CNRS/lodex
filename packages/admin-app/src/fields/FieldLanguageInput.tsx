import { MenuItem } from '@mui/material';

import { languages } from '@lodex/common';
import getFieldClassName from '@lodex/frontend-common/utils/getFieldClassName.ts';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { TextField } from '@lodex/frontend-common/form-fields/TextField.tsx';
import { useId, type ComponentProps } from 'react';
import type { Field } from '@lodex/frontend-common/fields/types.ts';
import { LabelWithHelp } from '../ui';

export const FieldLanguageInputComponent = ({
    field,
    ...props
}: Partial<ComponentProps<typeof TextField>> & {
    field: Field;
}) => {
    const { translate } = useTranslate();
    const labelId = useId();

    const languagesItems = languages.map((language) => (
        <MenuItem
            className={`language_${getFieldClassName(field)}`}
            key={language.code}
            value={language.code}
        >
            {language.label}
        </MenuItem>
    ));

    return (
        <div>
            {/* the "?" says who sees the field */}
            <LabelWithHelp
                id={labelId}
                label={translate('language')}
                help={translate('language_help')}
            />
            <TextField
                {...props}
                select
                name="language"
                // labelled by LabelWithHelp, to hold the "?"
                label=""
                SelectProps={{ labelId }}
                fullWidth
                sx={{}}
            >
                {/* @ts-expect-error TS2769 */}
                <MenuItem
                    className={`language_${getFieldClassName(field)}`}
                    key={null}
                    value={null}
                >
                    {translate('none')}
                </MenuItem>
                {languagesItems}
            </TextField>
        </div>
    );
};

export default FieldLanguageInputComponent;
