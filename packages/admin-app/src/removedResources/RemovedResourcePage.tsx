import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { Box } from '@mui/material';
import compose from 'recompose/compose';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { PageHeader } from '../ui';
import redirectToDashboardIfNoField from '../redirectToDashboardIfNoField';
import withInitialData from '../withInitialData';
import ExportButton from './ExportButton';
import ImportButton from './ImportButton';
import RemovedResourceList from './RemovedResourceList';

export const RemovedResourcePageComponent = () => {
    const { translate } = useTranslate();
    return (
        <Box>
            <PageHeader
                icon={<VisibilityOffIcon color="primary" />}
                title={translate('hidden_resources')}
                meta={translate('hidden_resources_description')}
                actions={
                    <>
                        <ImportButton />
                        <ExportButton />
                    </>
                }
            />
            <RemovedResourceList />
        </Box>
    );
};

export default compose(
    redirectToDashboardIfNoField,
    withInitialData,
)(RemovedResourcePageComponent);
