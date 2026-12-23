import { useId } from 'react';
import { TextField } from '@lodex/frontend-common/form-fields/TextField';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { LabelWithHelp } from '../ui';

export const FieldInternalNameComponent = () => {
    const { translate } = useTranslate();
    const inputId = useId();

    return (
        <div>
            {/* the "?" tells it from the label */}
            <LabelWithHelp
                htmlFor={inputId}
                label={translate('internalName')}
                help={translate('internal_name_help')}
            />
            <TextField
                id={inputId}
                name="internalName"
                // labelled by LabelWithHelp, to hold the "?"
                label=""
                fullWidth
            />
        </div>
    );
};

export default FieldInternalNameComponent;
