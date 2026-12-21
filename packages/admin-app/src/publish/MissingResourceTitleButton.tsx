import { IconButton, Tooltip } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { selectIsResourceTitleMissing } from './resourceTitle';

// The resource title is chosen in the syndication of the search page
const SYNDICATION_URL = '/display/search';

export const MissingResourceTitleButtonComponent = ({
    isMissing,
}: {
    isMissing: boolean;
}) => {
    const { translate } = useTranslate();
    if (!isMissing) {
        return null;
    }
    const label = translate('publish_resource_title_required');
    return (
        <Tooltip title={label}>
            <IconButton
                color="warning"
                component={Link}
                to={SYNDICATION_URL}
                aria-label={label}
            >
                <WarningIcon />
            </IconButton>
        </Tooltip>
    );
};

export const MissingResourceTitleButton = () => (
    <MissingResourceTitleButtonComponent
        isMissing={useSelector(selectIsResourceTitleMissing)}
    />
);
