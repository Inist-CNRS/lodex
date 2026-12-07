import { Box, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

import { addField } from '@lodex/frontend-common/fields/reducer';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { parseValue } from '@lodex/common';
import { fromParsing, fromSubresources } from '../selectors';
import { ColumnAutocomplete, FormDialog, stackedFieldsSx } from '../ui';

// The columns a field can take its value from: those of the dataset, or the
// keys of the subresource values on a subresource page
// @ts-expect-error TS7006
export const getAddableColumns = (columns, lines, subresource) => {
    if (!subresource) {
        return columns as string[];
    }
    const value = parseValue(lines[0]?.[subresource.path] || '');
    return Object.keys((Array.isArray(value) ? value[0] : value) || {}).sort(
        (a, b) => a.toLowerCase().localeCompare(b.toLowerCase()),
    );
};

interface AddFromColumnDialogComponentProps {
    onClose(...args: unknown[]): unknown;
}

// A new field whose value comes from a column: the field form opens with it
export const AddFromColumnDialogComponent = ({
    onClose,
}: AddFromColumnDialogComponentProps) => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const { filter, subresourceId } = useParams<{
        filter: string;
        subresourceId?: string;
    }>();
    const columns = useSelector(fromParsing.getParsedExcerptColumns);
    const lines = useSelector(fromParsing.getExcerptLines);
    const subresources = useSelector(fromSubresources.getSubresources);
    const [column, setColumn] = useState<string | null>(null);

    const subresource = subresourceId
        ? subresources.find(({ _id }) => _id === subresourceId)
        : undefined;
    const options = useMemo(
        () => getAddableColumns(columns, lines, subresource),
        [columns, lines, subresource],
    );

    return (
        <FormDialog
            open
            onClose={onClose}
            title={translate('a_column')}
            confirmLabel={translate('add_to_publication')}
            isConfirmDisabled={!column}
            onConfirm={() => {
                onClose();
                dispatch(
                    addField({
                        name: column,
                        scope: filter,
                        subresourceId,
                        subresourcePath: subresource?.path,
                    }),
                );
            }}
        >
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {translate('add_from_column_hint')}
            </Typography>
            <Box sx={stackedFieldsSx}>
                <ColumnAutocomplete
                    id="add-field-column"
                    label={translate('column')}
                    options={options}
                    value={column}
                    onChange={setColumn}
                />
            </Box>
        </FormDialog>
    );
};

export default AddFromColumnDialogComponent;
