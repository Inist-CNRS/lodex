import { Box, MenuItem } from '@mui/material';
import { useId } from 'react';
import { getFieldToCaptionForSpecificScope } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import getFieldClassName from '@lodex/frontend-common/utils/getFieldClassName.ts';
import FieldRepresentation from '@lodex/frontend-common/fields/FieldRepresentation';
import type { Field } from '@lodex/frontend-common/fields/types.ts';
import { TextField } from '@lodex/frontend-common/form-fields/TextField.tsx';
import { LabelWithHelp } from '../ui';

const FieldCaption = ({
    fields,
    scope,
    subresourceId,
}: {
    fields: Field[];
    scope: string;
    subresourceId?: string;
}) => {
    const { translate } = useTranslate();
    const labelId = useId();

    return (
        <Box>
            <LabelWithHelp
                id={labelId}
                label={translate('caption_of')}
                help={translate('caption_of_help')}
            />
            <TextField
                className="completes"
                name="completes"
                // labelled by LabelWithHelp, to hold the "?"
                label=""
                select
                fullWidth
                SelectProps={{
                    labelId,
                    // "None" rather than an empty box
                    displayEmpty: true,
                    renderValue: (option) =>
                        option ? (
                            <FieldRepresentation
                                field={fields.find((f) => f.name === option)}
                                shortMode
                            />
                        ) : (
                            <Box component="span" color="text.secondary">
                                {translate('completes_field_none')}
                            </Box>
                        ),
                }}
            >
                {/* @ts-expect-error TS2769 */}
                <MenuItem value={null}>
                    {translate('completes_field_none')}
                </MenuItem>
                {getFieldToCaptionForSpecificScope(
                    fields,
                    scope,
                    subresourceId,
                    // @ts-expect-error TS7006
                ).map((f) => (
                    <MenuItem
                        className={`completes-${getFieldClassName(f)}`}
                        key={f.name}
                        value={f.name}
                        sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                        }}
                    >
                        <FieldRepresentation field={f} />
                    </MenuItem>
                ))}
            </TextField>
        </Box>
    );
};

export default FieldCaption;
