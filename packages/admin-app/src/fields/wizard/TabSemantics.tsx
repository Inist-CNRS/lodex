import { Stack, Typography } from '@mui/material';
import { useId } from 'react';
import { useController } from 'react-hook-form';

import type { Field } from '@lodex/frontend-common/fields/types.ts';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import FieldLanguageInput from '../FieldLanguageInput.tsx';
import FieldSchemeInput from '../FieldSchemeInput.tsx';
import { ToggleChip, ToggleChips } from '../../ui';

// common properties, one click away
const SCHEME_SUGGESTIONS = [
    ['dcterms:title', 'http://purl.org/dc/terms/title'],
    ['dcterms:description', 'http://purl.org/dc/terms/description'],
    ['schema:name', 'http://schema.org/name'],
    ['skos:prefLabel', 'http://www.w3.org/2004/02/skos/core#prefLabel'],
];

const SchemeSuggestions = () => {
    const { translate } = useTranslate();
    const labelId = useId();
    const { field } = useController({ name: 'scheme' });
    return (
        // close to the scheme input they fill (8px, not the 20px between
        // inputs)
        <Stack gap={0.75} sx={{ mt: -1.5 }}>
            <Typography
                id={labelId}
                sx={{ fontSize: 14, color: 'text.secondary' }}
            >
                {translate('suggestions')}
            </Typography>
            <ToggleChips labelId={labelId}>
                {SCHEME_SUGGESTIONS.map(([label, uri]) => (
                    <ToggleChip
                        key={uri}
                        label={label}
                        isSelected={field.value === uri}
                        onToggle={() =>
                            field.onChange(field.value === uri ? '' : uri)
                        }
                    />
                ))}
            </ToggleChips>
        </Stack>
    );
};

export const TabSemanticsComponent = ({
    currentEditedField,
}: {
    currentEditedField: Field;
}) => {
    if (currentEditedField.subresourceId) {
        return null;
    }
    return (
        <>
            <FieldSchemeInput />
            <SchemeSuggestions />
            <FieldLanguageInput field={currentEditedField} />
        </>
    );
};

export default TabSemanticsComponent;
