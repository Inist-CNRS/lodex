import AddCircleIcon from '@mui/icons-material/AddCircle';
import EditIcon from '@mui/icons-material/Edit';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import {
    Stack,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { useId } from 'react';
import { useController, useWatch } from 'react-hook-form';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { iconToggleGroupSx } from '../ui';

const KINDS = [
    {
        name: 'enableAnnotationKindCorrection',
        label: 'field_annotation_kind_correction',
        Icon: EditIcon,
    },
    {
        name: 'enableAnnotationKindAddition',
        label: 'field_annotation_kind_addition',
        Icon: AddCircleIcon,
    },
    {
        name: 'enableAnnotationKindRemoval',
        label: 'field_annotation_kind_removal',
        Icon: RemoveCircleIcon,
    },
] as const;

// the kinds a visitor can propose, several at once: on unless turned off, as
// the switches they replace
const AnnotationKindGroup = ({ labelId }: { labelId: string }) => {
    const { translate } = useTranslate();
    const correction = useController({
        name: KINDS[0].name,
        defaultValue: true,
    });
    const addition = useController({ name: KINDS[1].name, defaultValue: true });
    const removal = useController({ name: KINDS[2].name, defaultValue: true });
    const controllers = [correction, addition, removal];
    const selected = KINDS.filter(
        (_, index) => controllers[index].field.value ?? true,
    ).map(({ name }) => name);

    return (
        <ToggleButtonGroup
            aria-labelledby={labelId}
            value={selected}
            onChange={(_, names: string[]) =>
                KINDS.forEach(({ name }, index) =>
                    controllers[index].field.onChange(names.includes(name)),
                )
            }
            sx={iconToggleGroupSx}
        >
            {KINDS.map(({ name, label, Icon }) => (
                <ToggleButton key={name} value={name} className={name}>
                    <Icon />
                    {translate(label)}
                </ToggleButton>
            ))}
        </ToggleButtonGroup>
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
        <Stack gap={0.375}>
            <Typography
                id={labelId}
                sx={{ fontSize: 14, color: 'text.secondary' }}
            >
                {translate('field_annotation_kind')}
            </Typography>
            <AnnotationKindGroup labelId={labelId} />
        </Stack>
    );
}

export default FieldAnnotationKind;
