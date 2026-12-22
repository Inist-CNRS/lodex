import { Button } from '@mui/material';
import { Add as AddNewIcon } from '@mui/icons-material';
import { connect } from 'react-redux';

import { addField } from '@lodex/frontend-common/fields/reducer';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

interface AddFieldButtonComponentProps {
    onAddNewField(...args: unknown[]): unknown;
    isFieldsLoading?: boolean;
    filter?: string;
    pageId?: string;
}

export const AddFieldButtonComponent = ({
    onAddNewField,
    isFieldsLoading,
    filter,
    pageId,
}: AddFieldButtonComponentProps) => {
    const { translate } = useTranslate();

    return (
        <Button
            variant="contained"
            color="primary"
            onClick={() => {
                onAddNewField({ scope: filter, pageId });
            }}
            disabled={isFieldsLoading}
            startIcon={<AddNewIcon />}
        >
            {translate('new_field')}
        </Button>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    isFieldsLoading: fromFields.isLoading(state),
});

const mapDispatchToProps = {
    onAddNewField: addField,
};

export const AddFieldButton = connect(
    mapStateToProps,
    mapDispatchToProps,
)(AddFieldButtonComponent);
