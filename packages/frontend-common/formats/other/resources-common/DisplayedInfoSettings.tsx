import { useCallback, useEffect, type ChangeEvent } from 'react';
import { Box, FormControlLabel, FormHelperText, Switch } from '@mui/material';

import { useTranslate } from '../../../i18n/I18NContext';
import SearchAutocomplete from '../../../fields/SearchAutocomplete';
import type { Field } from '../../../fields/types';
import { hasDisplayedField, toDisplayedFieldParams } from './displayedInfo';
import type { DisplayedFieldKey, ResourcesListArgs } from './types';
import { useCollectionFields } from './useCollectionFields';

type DisplayedInfoSettingsProps<A extends ResourcesListArgs> = {
    args: A;
    onChange: (args: A) => void;
    fields: Field[];
};

// Same labels as the search syndication of the "Search and facets" page.
const LABELS: Record<DisplayedFieldKey, string> = {
    title: 'resource_title',
    subtitle: 'resource_detail_third',
    summary: 'resource_description',
    detail1: 'resource_detail_first',
    detail2: 'resource_detail_second',
};

const DisplayedInfoSettings = <A extends ResourcesListArgs>({
    args,
    onChange,
    fields,
}: DisplayedInfoSettingsProps<A>) => {
    const { translate } = useTranslate();
    // A format saved before the setting shows the toggle on: saving it then
    // turns on the full display.
    const useSearchSyndication = args.useSearchSyndication !== false;

    const toggle = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange(
                toDisplayedFieldParams({
                    ...args,
                    useSearchSyndication: event.target.checked,
                }),
            );
        },
        [args, onChange],
    );

    const setField = useCallback(
        (key: DisplayedFieldKey, field: Field | null) => {
            const { [key]: _removed, ...others } = args.displayedFields ?? {};
            onChange(
                toDisplayedFieldParams({
                    ...args,
                    displayedFields: field?.name
                        ? { ...others, [key]: field.name }
                        : others,
                }),
            );
        },
        [args, onChange],
    );

    // A chosen field deleted from the model since would show as an empty
    // picker but still count as chosen: forget it, so the admin is asked for a
    // field. Only once the field list is loaded.
    useEffect(() => {
        const chosen = args.displayedFields ?? {};
        if (!fields.length) {
            return;
        }
        const names = new Set(fields.map((field) => field.name));
        const known = Object.fromEntries(
            Object.entries(chosen).filter(
                ([, name]) => name && names.has(name),
            ),
        );
        if (Object.keys(known).length !== Object.keys(chosen).length) {
            onChange(
                toDisplayedFieldParams({ ...args, displayedFields: known }),
            );
        }
    }, [args, fields, onChange]);

    const picker = (key: DisplayedFieldKey) => (
        <SearchAutocomplete
            testId={`autocomplete_displayed_field_${key}`}
            translation={translate(LABELS[key])}
            fields={fields}
            value={
                fields.find(
                    (field) => field.name === args.displayedFields?.[key],
                    // null, not undefined: the Autocomplete stays controlled
                ) ?? null
            }
            onChange={(_event: unknown, value: unknown) =>
                setField(key, value as Field | null)
            }
            clearText={translate('clear')}
        />
    );

    return (
        <Box display="flex" flexDirection="column" gap={2} width="100%">
            <FormControlLabel
                control={
                    <Switch checked={useSearchSyndication} onChange={toggle} />
                }
                label={translate('use_search_syndication_info')}
            />
            {!useSearchSyndication && (
                <Box display="flex" flexDirection="column" gap={2}>
                    {picker('title')}
                    {picker('subtitle')}
                    {picker('summary')}
                    <Box display="flex" gap="2rem">
                        {picker('detail1')}
                        {picker('detail2')}
                    </Box>
                    {!hasDisplayedField(args) && (
                        <FormHelperText error>
                            {translate('displayed_fields_required')}
                        </FormHelperText>
                    )}
                </Box>
            )}
        </Box>
    );
};

// The settings with the resource fields of the model, for the format admins.
export const DisplayedInfoSettingsFromStore = <A extends ResourcesListArgs>(
    props: Omit<DisplayedInfoSettingsProps<A>, 'fields'>,
) => <DisplayedInfoSettings {...props} fields={useCollectionFields()} />;

export default DisplayedInfoSettings;
