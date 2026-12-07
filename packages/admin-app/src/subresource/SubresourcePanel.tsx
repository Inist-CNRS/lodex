import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import {
    Alert,
    Box,
    Button,
    Checkbox,
    CircularProgress,
    FormControlLabel,
    FormGroup,
    FormLabel,
    MenuItem,
    TextField,
    Stack,
    Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';

import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromParsing, fromSubresources } from '../selectors';
import { SideDrawer, stackedFieldsSx } from '../ui';
import { DeleteSubresourceButton } from './DeleteSubresourceButton';
import {
    createSubresource,
    deleteSubresource,
    updateSubresource,
    type SubResource,
} from './index';
import type {
    CreateSubresourcePayload,
    DeleteSubresourcePayload,
} from './sagas';
import {
    getCandidateColumns,
    suggestIdentifier,
    suggestTitle,
    type CandidateColumn,
} from './subresourceSetup';

type Values = Pick<SubResource, 'name' | 'path' | 'identifier'>;

export type SubresourcePanelSubmit = {
    resource: Values;
    fields: string[];
    titleField: string | null;
};

type SubresourcePanelViewProps = {
    mode: 'create' | 'edit';
    open: boolean;
    onClose(): void;
    candidates: CandidateColumn[];
    initialValues?: Values;
    isSaving: boolean;
    error: string | null;
    onSubmit(values: SubresourcePanelSubmit): void;
    onDelete?(): void;
};

const monospace = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 13,
};

// The settings of a subresource and, on creation, its fields and page title
export const SubresourcePanelView = ({
    mode,
    open,
    onClose,
    candidates,
    initialValues,
    isSaving,
    error,
    onSubmit,
    onDelete,
}: SubresourcePanelViewProps) => {
    const { translate } = useTranslate();
    const isCreation = mode === 'create';
    const [name, setName] = useState(initialValues?.name ?? '');
    // the name follows the column until the user types one
    const [isNameTyped, setNameTyped] = useState(!!initialValues);
    const [path, setPath] = useState(initialValues?.path ?? '');
    const [identifier, setIdentifier] = useState<string | null>(
        initialValues?.identifier ?? null,
    );
    const [fields, setFields] = useState<string[]>([]);
    const [titleField, setTitleField] = useState<string | null>(null);

    // the current column stays offered when the data no longer has it
    const options = useMemo(
        () =>
            initialValues?.path &&
            !candidates.some(({ column }) => column === initialValues.path)
                ? [
                      {
                          column: initialValues.path,
                          count: 0,
                          keys: initialValues.identifier
                              ? [initialValues.identifier]
                              : [],
                          usedBy: null,
                      },
                      ...candidates,
                  ]
                : candidates,
        [candidates, initialValues],
    );
    const keys = options.find(({ column }) => column === path)?.keys ?? [];

    const handlePathChange = (column: string) => {
        const columnKeys =
            options.find((option) => option.column === column)?.keys ?? [];
        setPath(column);
        if (!isNameTyped) {
            setName(column);
        }
        setIdentifier(suggestIdentifier(columnKeys));
        setFields(columnKeys);
        setTitleField(suggestTitle(columnKeys));
    };

    const handleFieldToggle = (key: string) => {
        if (fields.includes(key)) {
            setFields(fields.filter((field) => field !== key));
            if (titleField === key) {
                setTitleField(null);
            }
            return;
        }
        // in the order of the keys
        setFields(keys.filter((k) => k === key || fields.includes(k)));
    };

    // an old subresource may have no column: it can still be renamed
    const isValid = !!name.trim() && (!!path || !isCreation);

    return (
        <SideDrawer
            open={open}
            // stays open while saving
            onClose={() => !isSaving && onClose()}
            icon={<DocumentScannerIcon fontSize="small" />}
            title={translate(
                isCreation ? 'new_subresource' : 'subresource_settings',
            )}
            actions={
                <>
                    {!isCreation && onDelete && (
                        <Box sx={{ mr: 'auto' }}>
                            <DeleteSubresourceButton onClick={onDelete} />
                        </Box>
                    )}
                    <Button
                        variant="outlined"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        {translate('cancel')}
                    </Button>
                    <Button
                        variant="contained"
                        disabled={!isValid || isSaving}
                        startIcon={
                            isSaving ? (
                                <CircularProgress size={16} color="inherit" />
                            ) : undefined
                        }
                        onClick={() =>
                            onSubmit({
                                resource: {
                                    name: name.trim(),
                                    path,
                                    identifier,
                                },
                                fields: isCreation ? fields : [],
                                titleField: isCreation ? titleField : null,
                            })
                        }
                    >
                        {translate(isCreation ? 'create' : 'save')}
                    </Button>
                </>
            }
        >
            <Stack gap={1.5} sx={{ pt: 1, ...stackedFieldsSx }}>
                {error && <Alert severity="error">{error}</Alert>}
                <TextField
                    label={translate('subresource_name')}
                    required
                    value={name}
                    onChange={(event) => {
                        setName(event.target.value);
                        setNameTyped(true);
                    }}
                />
                {options.length === 0 ? (
                    <Alert severity="info">
                        {translate('subresource_no_column')}
                    </Alert>
                ) : (
                    <TextField
                        select
                        required={isCreation}
                        label={translate('subresource_column')}
                        value={path}
                        onChange={(event) =>
                            handlePathChange(event.target.value)
                        }
                        SelectProps={{
                            renderValue: (value) => (
                                <Box component="span" sx={monospace}>
                                    {value as string}
                                </Box>
                            ),
                        }}
                    >
                        {options.map(({ column, count, keys, usedBy }) => (
                            <MenuItem
                                key={column}
                                value={column}
                                disabled={!!usedBy}
                                sx={{ display: 'block' }}
                            >
                                <Box sx={monospace}>{column}</Box>
                                <Typography
                                    component="span"
                                    sx={{
                                        fontSize: 12,
                                        color: 'text.secondary',
                                    }}
                                >
                                    {usedBy
                                        ? translate('subresource_used')
                                        : keys.length
                                          ? `${translate('subresource_items', {
                                                smart_count: count,
                                            })} · ${keys.join(', ')}`
                                          : translate('subresource_no_object')}
                                </Typography>
                            </MenuItem>
                        ))}
                    </TextField>
                )}
                {isCreation && keys.length > 0 && (
                    <>
                        <Box>
                            <FormLabel component="legend">
                                {translate('subresource_fields')}
                            </FormLabel>
                            <FormGroup row>
                                {keys.map((key) => (
                                    <FormControlLabel
                                        key={key}
                                        label={key}
                                        control={
                                            <Checkbox
                                                size="small"
                                                checked={fields.includes(key)}
                                                onChange={() =>
                                                    handleFieldToggle(key)
                                                }
                                            />
                                        }
                                    />
                                ))}
                            </FormGroup>
                        </Box>
                        <TextField
                            select
                            label={translate('subresource_page_title')}
                            value={titleField ?? ''}
                            onChange={(event) =>
                                setTitleField(event.target.value || null)
                            }
                            SelectProps={{ displayEmpty: true }}
                        >
                            <MenuItem value="">{translate('none')}</MenuItem>
                            {fields.map((key) => (
                                <MenuItem key={key} value={key}>
                                    {key}
                                </MenuItem>
                            ))}
                        </TextField>
                    </>
                )}
                <TextField
                    select
                    label={translate('subresource_id')}
                    helperText={translate('subresource_identifier_hint')}
                    value={identifier ?? ''}
                    onChange={(event) =>
                        setIdentifier(event.target.value || null)
                    }
                    disabled={!path}
                    SelectProps={{ displayEmpty: true }}
                >
                    <MenuItem value="">{translate('none')}</MenuItem>
                    {keys.map((key) => (
                        <MenuItem key={key} value={key}>
                            {key}
                        </MenuItem>
                    ))}
                </TextField>
            </Stack>
        </SideDrawer>
    );
};

type SubresourcePanelProps =
    | { mode: 'create'; open: boolean; onClose(): void }
    | {
          mode: 'edit';
          open: boolean;
          onClose(): void;
          subresource: SubResource;
      };

export const SubresourcePanel = (props: SubresourcePanelProps) => {
    const { translate } = useTranslate();
    const dispatch = useDispatch();
    const history = useHistory();
    const columns = useSelector(fromParsing.getParsedExcerptColumns);
    const lines = useSelector(fromParsing.getExcerptLines);
    const subresources = useSelector(fromSubresources.getSubresources);
    const [isSaving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const subresource = props.mode === 'edit' ? props.subresource : undefined;

    const candidates = useMemo(
        () =>
            getCandidateColumns(columns, lines, subresources, subresource?._id),
        [columns, lines, subresources, subresource?._id],
    );

    const handleSubmit = ({
        resource,
        fields,
        titleField,
    }: SubresourcePanelSubmit) => {
        if (subresource) {
            dispatch(updateSubresource({ _id: subresource._id, ...resource }));
            props.onClose();
            return;
        }
        setSaving(true);
        setError(null);
        const payload: CreateSubresourcePayload = {
            resource,
            fields,
            titleField,
            onDone: ({ id, missingFields, titleMissing }) => {
                setSaving(false);
                props.onClose();
                history.push(`/display/document/subresource/${id}`);
                const missing = [
                    ...missingFields,
                    ...(titleMissing
                        ? [translate('subresource_page_title')]
                        : []),
                ];
                if (missing.length) {
                    toast(
                        translate('subresource_partly_created', {
                            missing: missing.join(', '),
                        }),
                        { type: 'warning' },
                    );
                }
            },
            onError: (error) => {
                setSaving(false);
                setError(error.message || translate('subresource_not_created'));
            },
        };
        dispatch(createSubresource(payload));
    };

    const handleDelete = () => {
        if (!subresource) {
            return;
        }
        setSaving(true);
        setError(null);
        const payload: DeleteSubresourcePayload = {
            id: subresource._id,
            // the subresource has left the list: the index can't pick it
            onDone: () => {
                setSaving(false);
                props.onClose();
                history.push('/display/document/subresource');
            },
            onError: (error) => {
                setSaving(false);
                setError(error.message || translate('subresource_not_deleted'));
            },
        };
        dispatch(deleteSubresource(payload));
    };

    if (!props.open) {
        return null;
    }

    return (
        <SubresourcePanelView
            mode={props.mode}
            open
            onClose={props.onClose}
            candidates={candidates}
            initialValues={subresource}
            isSaving={isSaving}
            error={error}
            onSubmit={handleSubmit}
            onDelete={handleDelete}
        />
    );
};
