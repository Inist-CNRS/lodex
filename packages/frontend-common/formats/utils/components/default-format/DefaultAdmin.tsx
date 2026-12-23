import { Typography } from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';

// a title, like the groups of settings of the other formats
const DefaultAdmin = () => {
    const { translate } = useTranslate();
    return (
        <Typography
            component="h3"
            sx={{ fontSize: 16, fontWeight: 600, color: 'text.primary' }}
        >
            {translate('format_without_params')}
        </Typography>
    );
};

export default DefaultAdmin;
