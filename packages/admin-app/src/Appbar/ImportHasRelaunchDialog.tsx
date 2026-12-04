import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Button, Stack, Typography } from '@mui/material';
import { useHistory } from 'react-router';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { FormDialog } from '../ui';

interface ImportHasRelaunchDialogProps {
    onClose(): void;
    data: {
        hasEnrichments: boolean;
        hasPrecomputed: boolean;
    };
}

const getTranslationKey = ({
    hasEnrichments,
    hasPrecomputed,
}: ImportHasRelaunchDialogProps['data']) => {
    if (hasEnrichments && hasPrecomputed) {
        return 'dialog_import_has_enrichments_and_precomputed';
    }
    return hasEnrichments
        ? 'dialog_import_has_enrichments'
        : 'dialog_import_has_precomputed';
};

// After a model import: the enrichments and precomputed it brings must be
// run again on this dataset
const ImportHasRelaunchDialog = ({
    onClose,
    data,
}: ImportHasRelaunchDialogProps) => {
    const { translate } = useTranslate();
    const history = useHistory();
    const key = getTranslationKey(data);
    const goTo = (path: string) => {
        onClose();
        history.push(path);
    };

    return (
        <FormDialog
            open
            onClose={onClose}
            maxWidth="sm"
            icon={<InfoOutlinedIcon color="info" />}
            title={translate(key)}
            onConfirm={onClose}
            hideCancel
            confirmProps={{ className: 'btn-save' }}
        >
            <Typography fontSize={14}>
                {translate(`${key}_description`)}
            </Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
                {data.hasEnrichments && (
                    <Button
                        variant="outlined"
                        onClick={() => goTo('/data/enrichment')}
                    >
                        {translate('enrichment')}
                    </Button>
                )}
                {data.hasPrecomputed && (
                    <Button
                        variant="outlined"
                        onClick={() => goTo('/data/precomputed')}
                    >
                        {translate('precomputed')}
                    </Button>
                )}
            </Stack>
        </FormDialog>
    );
};

export default ImportHasRelaunchDialog;
