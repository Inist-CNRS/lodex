import { Box, Stack, Typography } from '@mui/material';
import { useId, useMemo } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import type {
    Field,
    Transformer,
} from '@lodex/frontend-common/fields/types.ts';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import FieldInternalName from '../FieldInternalName.tsx';
import FieldLabelInput from '../FieldLabelInput.tsx';
import FieldLanguageInput from '../FieldLanguageInput.tsx';
import FieldToggleInternalScope from '../FieldToggleInternalScope.tsx';
import SourceValueToggle from '../sourceValue/SourceValueToggle.tsx';
import TransformerList from '../transformers/TransformerList.tsx';

// two fields side by side, stacked on a phone
export const twoColumnsSx = {
    display: 'grid',
    gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'repeat(2, minmax(0, 1fr))',
    },
    gap: 2,
    alignItems: 'end',
};

// the title of a group of inputs in a tab, under the tab's own title
export const groupTitleSx = {
    fontSize: 16,
    fontWeight: 600,
    color: 'text.primary',
};

export const TabGeneralComponent = ({
    field,
    subresourceUri,
    arbitraryMode,
}: {
    field?: Field;
    subresourceUri?: string;
    arbitraryMode: boolean;
}) => {
    const { translate } = useTranslate();
    const scopeLabelId = useId();
    const { control } = useFormContext();
    const transformersArray = useFieldArray({
        name: 'transformers',
        control,
    });
    const transformers = useMemo(
        () => (transformersArray.fields || []) as unknown as Transformer[],
        [transformersArray],
    );
    // the fields of the array keep the args they were mounted with: the
    // source rebuilds the operations from what is typed now
    const liveTransformers = (useWatch({ control, name: 'transformers' }) ||
        []) as Transformer[];
    const updateTransformers = transformersArray.replace;

    return (
        <>
            <Box sx={twoColumnsSx}>
                <FieldLabelInput />
                <FieldInternalName />
            </Box>
            <Box sx={{ ...twoColumnsSx, alignItems: 'start' }}>
                <Stack gap={0.75}>
                    <Typography
                        id={scopeLabelId}
                        sx={{ fontSize: 14, color: 'text.secondary' }}
                    >
                        {translate('internalScope')}
                    </Typography>
                    <FieldToggleInternalScope
                        name="internalScopes"
                        labelId={scopeLabelId}
                    />
                </Stack>
                {/* a subresource field has no language */}
                {!subresourceUri && field && (
                    <FieldLanguageInput field={field} />
                )}
            </Box>
            <SourceValueToggle
                transformers={liveTransformers}
                updateTransformers={updateTransformers}
                selectedSubresourceUri={subresourceUri}
                arbitraryMode={arbitraryMode}
            />
            <TransformerList
                {...transformersArray}
                type="transform"
                fields={transformers}
                isSubresourceField={!!subresourceUri}
            />
        </>
    );
};

export default TabGeneralComponent;
