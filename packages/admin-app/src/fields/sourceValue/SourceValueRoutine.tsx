import { useEffect, useMemo, useState } from 'react';
import {
    Box,
    Button,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { useSelector } from 'react-redux';
import { getFieldForSpecificScope } from '@lodex/common';
import SearchAutocomplete from '@lodex/frontend-common/fields/SearchAutocomplete';
import { RoutinePicker } from '../RoutinePicker';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import type { TransformerDraft } from '@lodex/frontend-common/fields/types';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const SourceValueRoutine = ({
    updateDefaultValueTransformers,
    value,
}: {
    updateDefaultValueTransformers: (transformers: TransformerDraft[]) => void;
    value?: string | null;
}) => {
    const { translate } = useTranslate();
    const fields = useSelector((state: any) =>
        // copy: getFields is memoized and shared, never sort it in place
        [...fromFields.getFields(state)].sort((a, b) =>
            a.label.localeCompare(b.label),
        ),
    );
    const [routine, setRoutine] = useState('');
    const [routineArgs, setRoutineArgs] = useState([]);
    const [routineFields, setRoutineFields] = useState([null]);
    const [first, setFirst] = useState(true);

    const fieldsResource = useMemo(
        () => getFieldForSpecificScope(fields, 'collection'),
        [fields],
    );

    useEffect(() => {
        if (typeof value === 'string') {
            setRoutine(value.split('/').slice(0, 4).join('/'));
            const args = value.split('/').slice(4);
            // @ts-expect-error TS2345
            setRoutineArgs(args);
            const filteredRoutineFields = args
                .map((arg) => {
                    // @ts-expect-error TS7006
                    return fieldsResource.find((field) => {
                        return field.name === arg;
                    });
                })
                .filter(Boolean);
            if (filteredRoutineFields.length === 0) {
                setRoutineFields([null]);
            } else {
                setRoutineFields(filteredRoutineFields);
            }
        }
    }, [value]);

    useEffect(() => {
        if (!first) {
            const finalRoutine = [routine, ...routineArgs].join('/');
            const transformers = [
                {
                    operation: 'ROUTINE',
                    args: [
                        {
                            name: 'value',
                            type: 'string',
                            value: finalRoutine,
                        },
                    ],
                },
            ];
            updateDefaultValueTransformers(transformers);
        } else {
            setFirst(false);
        }
    }, [routine, routineArgs]);

    // @ts-expect-error TS7006
    const handleRoutineChange = (event) => {
        setRoutine(event.target.value);
        // Conserver les champs sélectionnés et les arguments lors d'un changement de routine
    };

    // @ts-expect-error TS7006
    const handleRoutineFieldChange = (newIndex, newValue) => {
        const newField = routineFields.map((field, index) => {
            if (index === newIndex) {
                return newValue;
            }
            return field;
        });
        setRoutineFields(newField);
        // @ts-expect-error TS2345
        setRoutineArgs(newField.map((field) => field.name));
    };

    const handleAddField = () => {
        setRoutineFields([...routineFields, null]);
    };

    // @ts-expect-error TS7006
    const handleDeleteField = (deleteIndex) => {
        if (deleteIndex === 0 && routineFields.length === 1) {
            setRoutineFields([null]);
            setRoutineArgs([]);
            return;
        }
        const newField = routineFields
            .map((field, index) => {
                if (index === deleteIndex) {
                    return undefined;
                }
                return field;
            })
            .filter((field) => field !== undefined);
        setRoutineFields(newField);
        // @ts-expect-error TS2345
        setRoutineArgs(newField.map((field) => field.name));
    };

    return (
        <Stack gap={2}>
            <RoutinePicker
                value={routine}
                onChange={(url) =>
                    handleRoutineChange({ target: { value: url } })
                }
            />

            <Stack gap={1}>
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                    {translate('routine_args')}
                </Typography>

                {routineFields.map((field, index) => (
                    <Box
                        // @ts-expect-error TS2339
                        key={`${field?.name ?? 'default'}_${index}`}
                        sx={{ width: '100%' }}
                        display="flex"
                        // the label is above the input: line up with the input
                        alignItems="flex-end"
                        gap={1}
                    >
                        <SearchAutocomplete
                            testId={`autocomplete_routine_args_${index}`}
                            translation={`${translate('routine_arg')}${index + 1}`}
                            fields={fieldsResource}
                            onChange={(_, newValue) => {
                                handleRoutineFieldChange(index, newValue);
                            }}
                            value={field}
                            clearText={translate('clear')}
                            // its fields are those of the routine
                            disabled={!routine}
                        />
                        <Tooltip title={translate('routine_arg_delete')}>
                            {/* a disabled button gets no hover: the span does */}
                            <span>
                                <IconButton
                                    aria-label="delete field"
                                    onClick={() => handleDeleteField(index)}
                                    disabled={!routine}
                                >
                                    <DeleteIcon
                                        fontSize="small"
                                        color={routine ? 'action' : 'disabled'}
                                    />
                                </IconButton>
                            </span>
                        </Tooltip>
                    </Box>
                ))}

                <Button
                    color="inherit"
                    variant="outlined"
                    size="small"
                    aria-label="add field"
                    startIcon={<AddIcon />}
                    onClick={handleAddField}
                    disabled={!routine}
                    sx={{ alignSelf: 'flex-start', borderColor: 'divider' }}
                >
                    {translate('routine_arg_add')}
                </Button>
            </Stack>
        </Stack>
    );
};

export default SourceValueRoutine;
