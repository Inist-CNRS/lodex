import { Box, Typography } from '@mui/material';

import FormatEdition from './FormatEdition';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { groupTitleSx } from './wizard/TabGeneral';

const FieldFormatInput = () => {
    const { translate } = useTranslate();

    return (
        <Box id="step-value-format" component="section">
            <Typography component="h3" sx={{ ...groupTitleSx, mb: 1.5 }}>
                {translate('field_format')}
            </Typography>
            <FormatEdition />
        </Box>
    );
};

export default FieldFormatInput;
