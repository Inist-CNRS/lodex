import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import DownloadIcon from '@mui/icons-material/Download';
import { Button } from '@mui/material';
import { exportPrecomputedData } from '../api/precomputed';

export const DownloadPrecomputedResultButton = ({
    precomputedId,
}: {
    precomputedId: string;
}) => {
    const { translate } = useTranslate();

    const handleDownloadData = () => {
        exportPrecomputedData(precomputedId).then((response: any) => {
            const file = new Blob([response], { type: 'text/plain' });
            const element = document.createElement('a');
            element.href = URL.createObjectURL(file);
            element.download = 'precomputed-data-' + Date.now() + '.json';
            document.body.appendChild(element);
            element.click();
            document.body.removeChild(element);
        });
    };
    return (
        <Button
            onClick={handleDownloadData}
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<DownloadIcon />}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
        >
            {translate('download_data')}
        </Button>
    );
};
