import { Alert, AlertTitle, Box } from '@mui/material';
import { useSelector } from 'react-redux';

import { translate } from '../i18n/I18NContext';
import { fromUser } from '../sharedSelectors';

interface InvalidFormatProps {
    p: { t: (key: string) => string };
    format?: {
        name: string;
    } | null;
    value?: unknown;
}

const capitalize = (str: string) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1) : '';

// A format that can't show its value: a compact warning, for the admins only
const InvalidFormat = ({ p: polyglot, format, value }: InvalidFormatProps) => {
    const isAdmin = useSelector(fromUser.isAdmin);
    if (!isAdmin) {
        return null;
    }
    return (
        <Alert
            severity="warning"
            className="invalid-format"
            sx={{
                fontSize: 14,
                py: 0.5,
                '& .MuiAlert-message': { minWidth: 0 },
            }}
        >
            <AlertTitle sx={{ fontSize: 14, fontWeight: 600, mb: 0.25 }}>
                {polyglot.t('bad_format_error')}
            </AlertTitle>
            {polyglot.t('bad_format_details')}
            {format?.name && (
                <Box
                    sx={{
                        mt: 0.5,
                        color: 'text.secondary',
                        overflowWrap: 'anywhere',
                    }}
                >
                    {capitalize(polyglot.t('format'))}:{' '}
                    {polyglot.t(format.name)} ·{' '}
                    {capitalize(polyglot.t('value'))}:{' '}
                    {value === undefined ? 'undefined' : JSON.stringify(value)}
                </Box>
            )}
        </Alert>
    );
};

export default translate(InvalidFormat);
