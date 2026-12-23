import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { Save as SaveIcon } from '@mui/icons-material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import {
    Box,
    Button,
    ButtonGroup,
    CircularProgress,
    InputBase,
    Menu,
    MenuItem,
} from '@mui/material';
import React from 'react';
import ReactJson from 'react-json-view';
import datasetApi from '../api/dataset';
import { SideDrawer } from '../ui';

// @ts-expect-error TS7006
export const returnParsedValue = (value) => {
    try {
        return JSON.parse(value);
    } catch (e) {
        return value;
    }
};

// @ts-expect-error TS7006
export const isPrimitive = (value) => {
    return value !== Object(value);
};

// @ts-expect-error TS7006
export const tryParseJSONObjectOrArray = (jsonString) => {
    try {
        if (typeof jsonString === 'object') {
            return jsonString;
        }
        const parsed = JSON.parse(jsonString);
        if (parsed && typeof parsed === 'object') {
            return parsed;
        }
    } catch (e) {
        return false;
    }

    return false;
};

// @ts-expect-error TS7006
export const getValueBySavingType = (value, type, previousValue) => {
    if (type === 'number') {
        const parsedValue = Number(value);
        if (isNaN(parsedValue)) {
            throw new Error('value_not_a_number');
        }
        return parsedValue;
    }
    if (type === 'string') {
        const parsedValue = tryParseJSONObjectOrArray(value);
        if (parsedValue) {
            return JSON.stringify(value);
        }
        return value.toString();
    }
    if (type === 'boolean') {
        return [true, 'true', 1, '1', 'on', 'yes', 'oui', 'ok'].includes(value);
    }

    if (type === 'array') {
        const parsedValue = tryParseJSONObjectOrArray(value);
        if (!parsedValue || !(parsedValue instanceof Array)) {
            throw new Error('value_not_an_array');
        }
        return parsedValue;
    }

    if (type === 'object') {
        const parsedValue = tryParseJSONObjectOrArray(value);
        if (!parsedValue || typeof parsedValue !== 'object') {
            throw new Error('value_not_an_object');
        }
        return parsedValue;
    }

    // If no type is provided, we try to guess the type
    if (
        (value instanceof Array || value instanceof Object) &&
        typeof previousValue !== 'string'
    ) {
        return value;
    } else if (isPrimitive(previousValue)) {
        if (typeof previousValue === 'number') {
            return Number(value);
        }
        if (typeof previousValue === 'boolean') {
            return value === 'true';
        }
        if (typeof previousValue === 'string') {
            return value.toString();
        }
    }
    return JSON.stringify(value);
};

// @ts-expect-error TS7006
const isError = (value) => {
    return (
        typeof value === 'string' &&
        (value.startsWith('[Error]') || value.startsWith('ERROR'))
    );
};

// dark editor, as the rule editors
const codeSx = {
    width: '100%',
    minHeight: 140,
    padding: 1.5,
    borderRadius: 2,
    backgroundColor: '#272822',
    color: '#f8f8f2',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 14,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    alignItems: 'flex-start',
};

const SAVING_TYPES = ['number', 'string', 'boolean', 'array', 'object'];

interface SaveButtonProps {
    loading: boolean;
    onSave(type?: string): void;
}

// "Sauvegarder", with the type to save as in a menu
const SaveButton = ({ loading, onSave }: SaveButtonProps) => {
    const { translate } = useTranslate();
    const [isOpen, setOpen] = React.useState(false);
    const anchorRef = React.useRef<HTMLDivElement>(null);

    return (
        <>
            <ButtonGroup variant="contained" ref={anchorRef}>
                <Button
                    onClick={() => onSave()}
                    disabled={loading}
                    startIcon={
                        loading ? (
                            <CircularProgress size={18} color="inherit" />
                        ) : (
                            <SaveIcon />
                        )
                    }
                >
                    {translate('save')}
                </Button>
                <Button
                    size="small"
                    onClick={() => setOpen(true)}
                    disabled={loading}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    aria-label={translate('save_as', { type: '…' })}
                >
                    <ArrowDropDownIcon />
                </Button>
            </ButtonGroup>
            <Menu
                open={isOpen}
                onClose={() => setOpen(false)}
                anchorEl={anchorRef.current}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                {SAVING_TYPES.map((type) => (
                    <MenuItem
                        key={type}
                        onClick={() => {
                            onSave(type);
                            setOpen(false);
                        }}
                    >
                        {translate('save_as', { type })}
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
};

type Cell = {
    field: string;
    value: unknown;
    row: Record<string, unknown>;
};

interface ParsingEditCellProps {
    open: boolean;
    cell: Cell;
    onClose(): void;
    precomputedId?: string;
    onSaved?(): unknown;
}

// Quick edit of a cell of the dataset grid, in a drawer on the right
const ParsingEditCell = ({
    open,
    cell,
    onClose,
    precomputedId,
    onSaved,
}: ParsingEditCellProps) => {
    const { translate } = useTranslate();
    const [loading, setLoading] = React.useState(false);
    const [value, setValue] = React.useState(cell.value);
    // another cell was clicked
    React.useEffect(() => setValue(cell.value), [cell]);
    // precomputed rows have no uri: fall back on their own id
    const rowName = String(
        cell.row?.uri || cell.row?.ark || cell.row?.id || cell.row?._id || '',
    );

    const handleSave = async (type?: string) => {
        setLoading(true);
        try {
            let valueToSave;
            try {
                valueToSave = getValueBySavingType(value, type, cell.value);
            } catch (e) {
                toast(translate((e as Error).message), {
                    type: 'error',
                });
                throw new Error(translate((e as Error).message));
            }
            await datasetApi.updateData({
                precomputedId,
                row: cell.row,
                field: cell.field,
                value: valueToSave,
            });
            cell.row[cell.field] = valueToSave;
            onSaved?.();
            toast(translate('dataset_edit_success'), {
                type: 'success',
            });
            onClose();
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (isError(value)) {
        return (
            <SideDrawer
                open={open}
                onClose={onClose}
                title={
                    <Box component="span" sx={{ color: 'error.main' }}>
                        {translate('dataset_edit_enrichment_title', {
                            column_name: cell.field,
                            row_name: rowName,
                        })}
                    </Box>
                }
            >
                <Box component="pre" sx={{ ...codeSx, m: 0 }}>
                    {String(cell.value)}
                </Box>
            </SideDrawer>
        );
    }

    return (
        <SideDrawer
            open={open}
            onClose={onClose}
            title={
                // no color: the column on one line, the row below it
                <Box component="span" sx={{ display: 'block' }}>
                    {translate('edit_column', { column_name: cell.field })}
                    <Box
                        component="span"
                        sx={{
                            display: 'block',
                            fontSize: '0.85em',
                            fontWeight: 400,
                            color: 'text.secondary',
                        }}
                    >
                        {translate('row_number', { row_name: rowName })}
                    </Box>
                </Box>
            }
            actions={
                <>
                    <Button onClick={onClose} color="inherit">
                        {translate('cancel')}
                    </Button>
                    <SaveButton loading={loading} onSave={handleSave} />
                </>
            }
        >
            {isPrimitive(value) ? (
                <InputBase
                    value={value ?? ''}
                    onChange={(e) => setValue(e.target.value)}
                    multiline
                    minRows={6}
                    inputProps={{
                        'aria-label': translate('value'),
                        spellCheck: false,
                    }}
                    sx={codeSx}
                />
            ) : (
                <ReactJson
                    src={value as object}
                    theme="monokai"
                    enableClipboard={false}
                    collapsed={2}
                    onEdit={(e) => {
                        setValue(e.updated_src);
                    }}
                    onAdd={(e) => {
                        setValue(e.updated_src);
                    }}
                    onDelete={(e) => {
                        setValue(e.updated_src);
                    }}
                    style={{ borderRadius: 8, padding: 12 }}
                />
            )}
        </SideDrawer>
    );
};

export default ParsingEditCell;
