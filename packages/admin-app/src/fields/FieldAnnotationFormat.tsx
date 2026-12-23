import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import TextFieldsIcon from '@mui/icons-material/TextFields';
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
    FIELD_ANNOTATION_FORMAT_TEXT,
} from '@lodex/frontend-common/fields/selectors';
import { iconToggleGroupSx } from '../ui';

const FORMATS = [
    {
        value: FIELD_ANNOTATION_FORMAT_TEXT,
        label: 'field_annotation_format_text',
        Icon: TextFieldsIcon,
    },
    {
        value: FIELD_ANNOTATION_FORMAT_LIST,
        label: 'field_annotation_format_list',
        Icon: FormatListBulletedIcon,
    },
];

export function FieldAnnotationFormat() {
    const { translate } = useTranslate();
    const labelId = useId();
    const isFieldAnnotable = useWatch({ name: 'annotable' });
    const { field } = useController({ name: 'annotationFormat' });

    if (!isFieldAnnotable) {
        return null;
    }

    return (
        <Stack gap={0.375}>
            <Typography
                id={labelId}
                sx={{ fontSize: 14, color: 'text.secondary' }}
            >
                {translate('field_annotation_format')}
            </Typography>
            {/* one format: a click on the chosen one keeps it */}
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
                {FORMATS.map(({ value, label, Icon }) => (
                    <ToggleButton key={value} value={value}>
                        <Icon />
                        {translate(label)}
                    </ToggleButton>
                ))}
            </ToggleButtonGroup>
        </Stack>
    );
}

export default FieldAnnotationFormat;
