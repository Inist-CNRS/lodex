import { Visibility, VisibilityOff } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useState } from 'react';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import type { SharedState } from '@lodex/frontend-common/sharedReducers';
import {
    loadField,
    saveFieldSuccess,
} from '@lodex/frontend-common/fields/reducer';
import type { Field } from '@lodex/frontend-common/fields/types';
import fieldApi from '../api/field';

interface FieldVisibilityButtonsProps {
    selectedFields: string[];
    filter?: string;
    subresourceId?: string;
}

export const FieldVisibilityButtons = ({
    selectedFields,
    filter,
    subresourceId,
}: FieldVisibilityButtonsProps) => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const [isSaving, setIsSaving] = useState(false);
    const fields: (Field & { display?: boolean })[] = useSelector(
        (state: SharedState) =>
            fromFields.getEditingFields(state, { filter, subresourceId }),
        shallowEqual,
    );
    const isFieldsLoading = useSelector(fromFields.isLoading);
    const isDeleting = useSelector(fromFields.isRemoveFieldListPending);
    const selected = fields.filter((field) =>
        selectedFields.includes(field.name),
    );
    const visible = selected.filter((field) => field.display);
    const hidden = selected.filter((field) => !field.display);
    const disabled = isSaving || isFieldsLoading || isDeleting;

    const changeVisibility = async (display: boolean) => {
        if (disabled) return;

        const changedFields = display ? hidden : visible;
        if (changedFields.length === 0) return;

        setIsSaving(true);
        try {
            const success = await fieldApi.patchFieldVisibility(
                changedFields.map((field) => field._id),
                display,
            );
            if (!success) {
                toast(translate('field_visibility_error'), { type: 'error' });
                return;
            }
            // Trigger the usual publication flow once for the whole selection.
            dispatch(saveFieldSuccess());
        } catch {
            toast(translate('field_visibility_error'), { type: 'error' });
        } finally {
            // Also refresh after a failed request: the server may have applied it.
            dispatch(loadField());
            setIsSaving(false);
        }
    };

    if (selected.length === 0) return null;

    return (
        <>
            <Button
                variant="outlined"
                color="primary"
                startIcon={<VisibilityOff />}
                disabled={disabled || visible.length === 0}
                onClick={() => changeVisibility(false)}
            >
                {translate('hide_selected_fields')}
            </Button>
            <Button
                variant="outlined"
                color="primary"
                startIcon={<Visibility />}
                disabled={disabled || hidden.length === 0}
                onClick={() => changeVisibility(true)}
            >
                {translate('show_selected_fields')}
            </Button>
        </>
    );
};
