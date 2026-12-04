import { Box, Typography } from '@mui/material';

import FormatEdition from './FormatEdition';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const FieldFormatInput = () => {
    const { translate } = useTranslate();

    return (
        <Box id="step-value-format">
            <Typography
                sx={{ fontSize: 12, color: 'text.secondary', mb: 0.75 }}
            >
                {translate('field_format')}
            </Typography>
            <FormatEdition />
        </Box>
    );
};

export default FieldFormatInput;
