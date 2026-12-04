import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { Button } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { URI_FIELD_NAME } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { importFields } from '../import';
import type { State } from '../reducers';
import { fromParsing, fromPublication } from '../selectors';

// as "Import a model" in the model menu of the top bar, but any field counts:
// an empty instance only holds the default uri field ('new' is the field
// being added)
const canImportModel = (state: State) =>
    fromParsing.hasUploadedFile(state) &&
    !fromPublication.hasPublishedDataset(state) &&
    !fromFields
        .getFieldNames(state)
        .some((name) => name !== URI_FIELD_NAME && name !== 'new');

// Starts a model from a file, on an instance with data and no field yet
export const ImportModelButton = () => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const isShown = useSelector(canImportModel);
    if (!isShown) {
        return null;
    }
    return (
        <Button
            component="label"
            variant="outlined"
            startIcon={<UploadFileOutlinedIcon />}
        >
            {translate('import_fields')}
            <input
                type="file"
                hidden
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                        dispatch(importFields(file));
                    }
                }}
            />
        </Button>
    );
};
