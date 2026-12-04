import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import ReplayIcon from '@mui/icons-material/Replay';
import { Box, Button, Stack } from '@mui/material';

type EnrichmentErrorsProps = {
    errorCount?: number;
    onRetry(): void;
};

// Rows the web service failed on, and the button to send them again
export const EnrichmentErrors = ({
    errorCount = 0,
    onRetry,
}: EnrichmentErrorsProps) => {
    const { translate } = useTranslate();
    if (!errorCount) {
        return (
            <Box component="span" sx={{ color: 'text.disabled' }}>
                —
            </Box>
        );
    }
    return (
        <Stack direction="row" alignItems="center" gap={1}>
            <Box component="span" sx={{ color: 'error.main', fontSize: 13 }}>
                {translate('enrichment_error_count', { errorCount })}
            </Box>
            <Button
                size="small"
                variant="outlined"
                startIcon={<ReplayIcon />}
                onClick={(event) => {
                    // in the list, the row would open the form
                    event.stopPropagation();
                    onRetry();
                }}
            >
                {translate('retry')}
            </Button>
        </Stack>
    );
};
