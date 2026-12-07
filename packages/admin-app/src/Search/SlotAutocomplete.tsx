import { Autocomplete, Box, MenuItem, TextField } from '@mui/material';

import FieldRepresentation from '@lodex/frontend-common/fields/FieldRepresentation';
import { filterOptions } from '@lodex/frontend-common/fields/searchUtils';

// the "none" option has no name, like in SearchAutocomplete
type SlotField = { _id?: string; label: string; name: string };

type SlotAutocompleteProps = {
    id: string;
    testId: string;
    fields: SlotField[];
    value: SlotField | null;
    onChange(event: unknown, value: SlotField | null): void;
    placeholder?: string;
    clearText: string;
    isLoading?: boolean;
};

// A compact field picker labelled from outside (mockup A): the field shows
// the label of the chosen field, its code apart on the right.
export const SlotAutocomplete = ({
    id,
    testId,
    fields,
    value,
    onChange,
    placeholder,
    clearText,
    isLoading = false,
}: SlotAutocompleteProps) => (
    <Autocomplete<SlotField>
        id={id}
        data-testid={testId}
        fullWidth
        size="small"
        options={fields}
        value={value}
        filterOptions={filterOptions}
        clearText={clearText}
        getOptionLabel={(option) => option.label}
        renderOption={(props, option) => (
            <MenuItem
                {...props}
                key={option._id ?? 'none'}
                sx={{ whiteSpace: 'normal' }}
            >
                {/*
                 // @ts-expect-error TS2322 */}
                <FieldRepresentation field={option} />
            </MenuItem>
        )}
        renderInput={(params) => (
            <TextField
                {...params}
                placeholder={placeholder}
                disabled={isLoading}
                InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                        <>
                            {value?.name && (
                                <Box
                                    component="span"
                                    sx={{
                                        fontFamily: 'monospace',
                                        fontSize: '0.8rem',
                                        color: 'info.main',
                                        marginRight: 1,
                                    }}
                                >
                                    {value.name}
                                </Box>
                            )}
                            {params.InputProps.endAdornment}
                        </>
                    ),
                }}
            />
        )}
        onChange={onChange}
    />
);
