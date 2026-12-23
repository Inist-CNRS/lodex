import { useId } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useFormContext, useWatch } from 'react-hook-form';
import { TextField } from '@lodex/frontend-common/form-fields/TextField';
import { FIELD_ANNOTATION_FORMAT_LIST } from '@lodex/frontend-common/fields/selectors';
import { LabelWithHelp } from '../ui';

export function FieldAnnotationFormatListOptions() {
    const { translate } = useTranslate();
    const inputId = useId();
    const { control } = useFormContext();
    const isFieldAnnotable = useWatch({
        control,
        name: 'annotable',
    });
    const fieldAnnotationFormat = useWatch({
        control,
        name: 'annotationFormat',
    });

    if (
        !isFieldAnnotable ||
        fieldAnnotationFormat !== FIELD_ANNOTATION_FORMAT_LIST
    ) {
        return null;
    }

    return (
        <div>
            {/* the "?" says how to type the values */}
            <LabelWithHelp
                htmlFor={inputId}
                label={translate('field_annotation_format_list_options')}
                help={translate(
                    'field_annotation_format_list_options_helptext',
                )}
            />
            <TextField
                id={inputId}
                name="annotationFormatListOptions"
                // labelled by LabelWithHelp, to hold the "?"
                label=""
                fullWidth
                multiline
                minRows={3}
                maxRows={10}
                transform={(value: string | string[]) => {
                    if (typeof value === 'string') {
                        return value;
                    }

                    return (value ?? []).join('\n');
                }}
            />
        </div>
    );
}

export default FieldAnnotationFormatListOptions;
