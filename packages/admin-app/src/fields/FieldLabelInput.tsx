import { useId } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { TextField } from '@lodex/frontend-common/form-fields/TextField.tsx';
import { LabelWithHelp } from '../ui';

interface FieldLabelInputComponentProps {
    disabled?: boolean;
}

export const FieldLabelInputComponent = ({
    disabled = false,
}: FieldLabelInputComponentProps) => {
    const { translate } = useTranslate();
    const inputId = useId();

    return (
        <div>
            {/* the "?" tells it from the internal name */}
            <LabelWithHelp
                htmlFor={inputId}
                label={translate('fieldLabel')}
                help={translate('field_label_help')}
            />
            <TextField
                id={inputId}
                name="label"
                // labelled by LabelWithHelp, to hold the "?"
                label=""
                fullWidth
                disabled={disabled}
            />
        </div>
    );
};

export default FieldLabelInputComponent;
