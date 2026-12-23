import { useEffect, useMemo, useState } from 'react';
import ListAltIcon from '@mui/icons-material/ListAlt';
import RoutineCatalog from '../wizard/RoutineCatalog';
import {
    Box,
    Button,
    IconButton,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { useSelector } from 'react-redux';
import { getFieldForSpecificScope } from '@lodex/common';
import SearchAutocomplete from '@lodex/frontend-common/fields/SearchAutocomplete';
import RoutineCatalogAutocomplete from '../wizard/RoutineCatalogAutocomplete';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import type {
    Field,
    TransformerDraft,
} from '@lodex/frontend-common/fields/types';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const isFilterRoutine = (routine: string) =>
    routine === '/api/run/filter' || routine === '/api/run/filter-v2';

const decodeFilterValue = (value: string) => {
    try {
        return decodeURIComponent(value);
    } catch {
        // Older configurations may contain an unencoded percent sign.
        return value;
    }
};

// The API splits the decoded path on '/', so it cannot receive a literal slash.
// Dot segments are also normalized by browsers before the request.
const isInvalidFilterValue = (value: string) =>
    value.includes('/') || value === '.' || value === '..';

const SourceValueRoutine = ({
    updateDefaultValueTransformers,
    value,
}: {
    updateDefaultValueTransformers: (transformers: TransformerDraft[]) => void;
    value?: string | null;
}) => {
    const { translate } = useTranslate();
    const fields = useSelector(fromFields.getFields);
    const [openRoutineCatalog, setOpenRoutineCatalog] = useState(false);
    const [routine, setRoutine] = useState('');
    const [routineArgs, setRoutineArgs] = useState<string[]>([]);
    const [routineFields, setRoutineFields] = useState<(Field | null)[]>([
        null,
    ]);
    const [filterValue, setFilterValue] = useState('');

    const fieldsResource: Field[] = useMemo(
        () =>
            getFieldForSpecificScope(
                [...fields].sort((a, b) => a.label.localeCompare(b.label)),
                'collection',
            ),
        [fields],
    );

    const isFilter = isFilterRoutine(routine);

    // Restore the configuration without writing it back merely on opening the form.
    useEffect(() => {
        if (typeof value !== 'string') {
            setRoutine('');
            setRoutineArgs([]);
            setRoutineFields([null]);
            setFilterValue('');
            return;
        }

        const nextRoutine = value.split('/').slice(0, 4).join('/');
        const args = value.split('/').slice(4).filter(Boolean);
        const filter = isFilterRoutine(nextRoutine);
        const fieldArgs = filter ? args.slice(0, 1) : args;
        const selectedFields = fieldArgs
            .map((arg) => fieldsResource.find((field) => field.name === arg))
            .filter((field): field is Field => Boolean(field));

        setRoutine(nextRoutine);
        setRoutineArgs(fieldArgs);
        setRoutineFields(selectedFields.length ? selectedFields : [null]);
        setFilterValue(filter ? decodeFilterValue(args[1] ?? '') : '');
    }, [value, fieldsResource]);

    const updateRoutine = (
        nextRoutine: string,
        args: string[],
        nextFilterValue = '',
    ) => {
        const finalArgs = [...args];
        if (
            isFilterRoutine(nextRoutine) &&
            args.length > 0 &&
            nextFilterValue !== '' &&
            !isInvalidFilterValue(nextFilterValue)
        ) {
            finalArgs.push(encodeURIComponent(nextFilterValue));
        }

        const finalRoutine =
            nextRoutine && finalArgs.length === 0
                ? nextRoutine + '/'
                : [nextRoutine, ...finalArgs].join('/');
        if (finalRoutine === value) {
            return;
        }

        updateDefaultValueTransformers([
            {
                operation: 'ROUTINE',
                args: [{ name: 'value', type: 'string', value: finalRoutine }],
            },
        ]);
    };

    const handleRoutineChange = (event: { target: { value: string } }) => {
        const nextRoutine = event.target.value.replace(/\/$/, '');
        const nextIsFilter = isFilterRoutine(nextRoutine);
        const args = nextIsFilter ? routineArgs.slice(0, 1) : routineArgs;
        const nextFilterValue = isFilter && nextIsFilter ? filterValue : '';
        setRoutine(nextRoutine);
        setRoutineArgs(args);
        setFilterValue(nextFilterValue);
        if (nextIsFilter) {
            setRoutineFields([routineFields[0] ?? null]);
        }
        updateRoutine(nextRoutine, args, nextFilterValue);
    };

    const updateFields = (newFields: (Field | null)[]) => {
        const args = newFields.flatMap((field) => (field ? [field.name] : []));
        const nextFilterValue =
            isFilter && args.length === 0 ? '' : filterValue;
        setRoutineFields(newFields.length ? newFields : [null]);
        setRoutineArgs(args);
        setFilterValue(nextFilterValue);
        updateRoutine(routine, args, nextFilterValue);
    };

    const handleRoutineFieldChange = (
        newIndex: number,
        newValue: Field | null,
    ) =>
        updateFields(
            routineFields.map((field, index) =>
                index === newIndex ? newValue : field,
            ),
        );

    const handleAddField = () => {
        setRoutineFields([...routineFields, null]);
    };

    const handleDeleteField = (deleteIndex: number) =>
        updateFields(routineFields.filter((_, index) => index !== deleteIndex));

    const handleFilterValueChange = (newValue: string) => {
        setFilterValue(newValue);
        if (!isInvalidFilterValue(newValue)) {
            updateRoutine(routine, routineArgs, newValue);
        }
    };

    return (
        <Box mt={4} sx={{ flexGrow: 1, overflow: 'hidden', px: 3 }}>
            <Box
                sx={{ width: '100%' }}
                mt={1}
                display="flex"
                alignItems="center"
            >
                <RoutineCatalogAutocomplete
                    // @ts-expect-error TS2322
                    onChange={handleRoutineChange}
                    currentValue={isFilter ? routine + '/' : routine}
                    label={translate('enter_a_routine_value')}
                />

                <Box style={{ marginLeft: '10px', height: '56px' }}>
                    <Button
                        variant="contained"
                        color="primary"
                        onClick={() => setOpenRoutineCatalog(true)}
                        sx={{ height: '100%' }}
                    >
                        <ListAltIcon fontSize="medium" />
                    </Button>
                </Box>

                <RoutineCatalog
                    // @ts-expect-error TS2322
                    isOpen={openRoutineCatalog}
                    handleClose={() => setOpenRoutineCatalog(false)}
                    onChange={handleRoutineChange}
                    currentValue={value}
                />
            </Box>

            <Box mt={3} sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle2">
                    {translate('routine_args')}
                </Typography>

                {routineFields.map((field, index) => (
                    <Box
                        key={`${field?.name ?? 'default'}_${index}`}
                        sx={{ width: '100%' }}
                        mt={1}
                        display="flex"
                        alignItems="center"
                    >
                        <SearchAutocomplete
                            testId={`autocomplete_routine_args_${index}`}
                            translation={`${translate('routine_arg')}${index + 1}`}
                            fields={fieldsResource}
                            onChange={(_, newValue) => {
                                handleRoutineFieldChange(
                                    index,
                                    newValue as Field | null,
                                );
                            }}
                            value={field}
                            clearText={translate('clear')}
                        />
                        <Tooltip title={translate('routine_arg_delete')}>
                            <IconButton
                                color="warning"
                                aria-label="delete field"
                                sx={{ marginLeft: '10px' }}
                                onClick={() => handleDeleteField(index)}
                            >
                                <DeleteIcon fontSize="medium" />
                            </IconButton>
                        </Tooltip>
                    </Box>
                ))}

                {isFilter ? (
                    <TextField
                        fullWidth
                        sx={{ mt: 2 }}
                        label={translate('routine_filter_value')}
                        value={filterValue}
                        disabled={!routineFields[0]}
                        error={isInvalidFilterValue(filterValue)}
                        helperText={
                            isInvalidFilterValue(filterValue)
                                ? translate('routine_filter_invalid_value')
                                : undefined
                        }
                        onChange={(event) =>
                            handleFilterValueChange(event.target.value)
                        }
                    />
                ) : (
                    <Box
                        mt={1}
                        sx={{
                            width: 'fit-content',
                            marginLeft: 'auto',
                            marginRight: 'auto',
                        }}
                    >
                        <Tooltip title={translate('routine_arg_add')}>
                            <IconButton
                                color="primary"
                                aria-label="add field"
                                onClick={handleAddField}
                                sx={{ marginRight: '50px' }}
                            >
                                <AddIcon fontSize="medium" />
                            </IconButton>
                        </Tooltip>
                    </Box>
                )}
            </Box>
        </Box>
    );
};

export default SourceValueRoutine;
