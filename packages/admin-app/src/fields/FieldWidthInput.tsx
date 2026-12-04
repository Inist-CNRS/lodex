import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { TextField } from '@lodex/frontend-common/form-fields/TextField.tsx';

const FieldWidthInput = () => {
    const { translate } = useTranslate();

    return (
        <TextField
            className="width"
            name="width"
            fullWidth
            type="number"
            label={translate('field_width')}
            InputProps={{
                endAdornment: '%',
                inputProps: {
                    min: 10,
                    max: 100,
                    step: 10,
                },
            }}
        />
    );
};

export default FieldWidthInput;
