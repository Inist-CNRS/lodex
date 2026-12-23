import ChecklistIcon from '@mui/icons-material/Checklist';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import {
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { useId } from 'react';
import { useController, useWatch } from 'react-hook-form';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    FIELD_ANNOTATION_FORMAT_LIST,
    FIELD_ANNOTATION_FORMAT_LIST_KIND_MULTIPLE,
    FIELD_ANNOTATION_FORMAT_LIST_KIND_SINGLE,
} from '@lodex/frontend-common/fields/selectors.ts';
import { iconToggleGroupSx } from '../ui';

const KINDS = [
    {
        value: FIELD_ANNOTATION_FORMAT_LIST_KIND_SINGLE,
        label: 'field_annotation_format_list_kind_single',
        Icon: RadioButtonCheckedIcon,
    },
    {
        value: FIELD_ANNOTATION_FORMAT_LIST_KIND_MULTIPLE,
        label: 'field_annotation_format_list_kind_multiple',
        Icon: ChecklistIcon,
    },
];

export function FieldAnnotationFormatListKind() {
    const { translate } = useTranslate();
    const labelId = useId();
    const isFieldAnnotable = useWatch({ name: 'annotable' });
    const fieldAnnotationFormat = useWatch({ name: 'annotationFormat' });
    const { field } = useController({ name: 'annotationFormatListKind' });

    if (
        !isFieldAnnotable ||
        fieldAnnotationFormat !== FIELD_ANNOTATION_FORMAT_LIST
    ) {
        return null;
    }

    return (
        <Stack gap={0.375}>
            <Typography
                id={labelId}
                sx={{ fontSize: 14, color: 'text.secondary' }}
            >
                {translate('field_annotation_format_list_kind')}
            </Typography>
            {/* one kind: a click on the chosen one keeps it */}
            <ToggleButtonGroup
                aria-labelledby={labelId}
                exclusive
                value={field.value ?? null}
                onChange={(_, value: string | null) => {
                    if (value !== null) {
                        field.onChange(value);
                    }
                }}
                sx={iconToggleGroupSx}
            >
                {KINDS.map(({ value, label, Icon }) => (
                    <ToggleButton key={value} value={value}>
                        <Icon />
                        {translate(label)}
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>
        </Stack>
    );
}

export default FieldAnnotationFormatListKind;
