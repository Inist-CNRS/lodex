import { useCallback, useState, type ChangeEvent } from 'react';
import { TextField } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import { DEFAULT_SIMILAR_RESOURCES, MAX_SIMILAR_RESOURCES } from './pageSize';
import { toMaxResources } from './resourcesLimit';
import type { ResourcesListArgs } from './types';
import { withParam } from './withParam';

// "Maximum number of resources" (params.maxResources). Similar resources are
// all loaded in one call, so they are clamped to MAX_SIMILAR_RESOURCES and,
// with nothing saved, the field shows the routine's default (10), so its
// arrows start from there; other sources have no bound and an empty field
// means no limit.
const MaxResourcesField = <A extends ResourcesListArgs>({
    args,
    onChange,
    isSimilar,
}: {
    args: A;
    onChange: (args: A) => void;
    isSimilar: boolean;
}) => {
    const { translate } = useTranslate();
    // What is typed, while the field is edited: emptied, it must not show the
    // default again before another maximum is typed.
    const [text, setText] = useState<string | null>(null);

    const handleChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            setText(event.target.value);
            const value = toMaxResources(parseInt(event.target.value, 10));
            onChange(
                withParam(
                    args,
                    'maxResources',
                    value !== undefined && isSimilar
                        ? Math.min(value, MAX_SIMILAR_RESOURCES)
                        : value,
                ),
            );
        },
        [onChange, args, isSimilar],
    );

    return (
        <TextField
            label={translate('max_resources')}
            helperText={translate(
                isSimilar
                    ? 'max_resources_similar_helper'
                    : 'max_resources_helper',
            )}
            onChange={handleChange}
            onBlur={() => setText(null)}
            value={
                text ??
                args.params?.maxResources ??
                (isSimilar ? DEFAULT_SIMILAR_RESOURCES : '')
            }
            type="number"
            inputProps={
                isSimilar ? { min: 1, max: MAX_SIMILAR_RESOURCES } : { min: 1 }
            }
            fullWidth
        />
    );
};

export default MaxResourcesField;
