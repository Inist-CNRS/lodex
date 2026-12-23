import { loadField } from '@lodex/frontend-common/fields/reducer';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import TitleIcon from '@mui/icons-material/Title';
import { Typography } from '@mui/material';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import DatasetOverviewSelect from '../fields/DatasetOverviewSelect';
import { FormSection } from '../ui';

// The fields giving the title and the description of the published site,
// chosen among those of the home page. Saved as soon as chosen, not with the
// rest of the configuration
export const SiteOverviewSection = () => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    // the fields are not loaded on this page otherwise
    useEffect(() => {
        dispatch(loadField());
    }, [dispatch]);

    return (
        <FormSection
            title={translate('overview_dataset_card')}
            icon={<TitleIcon fontSize="small" />}
        >
            <DatasetOverviewSelect />
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {translate('overview_dataset_search_engines')}
            </Typography>
        </FormSection>
    );
};
