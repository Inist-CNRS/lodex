import { Stack, Typography } from '@mui/material';
import { useId } from 'react';
import { useController, useWatch } from 'react-hook-form';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ToggleChip, ToggleChips } from '../ui';

const KINDS = [
    {
        name: 'enableAnnotationKindCorrection',
        label: 'field_annotation_kind_correction',
    },
    {
        name: 'enableAnnotationKindAddition',
        label: 'field_annotation_kind_addition',
    },
    {
        name: 'enableAnnotationKindRemoval',
        label: 'field_annotation_kind_removal',
    },
];

// on unless turned off, as the switches it replaces
const AnnotationKindChip = ({
    name,
    label,
}: {
    name: string;
    label: string;
}) => {
    const { translate } = useTranslate();
    const { field } = useController({ name, defaultValue: true });
    const isSelected = field.value ?? true;
    return (
        <ToggleChip
            className={name}
            label={translate(label)}
            isSelected={isSelected}
            onToggle={() => field.onChange(!isSelected)}
        />
    );
};

export function FieldAnnotationKind() {
    const { translate } = useTranslate();
    const labelId = useId();
    const isFieldAnnotable = useWatch({ name: 'annotable' });

    if (!isFieldAnnotable) {
        return null;
    }

    return (
        <Stack gap={0.75}>
            <Typography
                id={labelId}
                sx={{ fontSize: 12, color: 'text.secondary' }}
            >
                {translate('field_annotation_kind')}
            </Typography>
            <ToggleChips labelId={labelId}>
                {KINDS.map((kind) => (
                    <AnnotationKindChip key={kind.name} {...kind} />
                ))}
            </ToggleChips>
        </Stack>
    );
}
export default FieldAnnotationKind;
