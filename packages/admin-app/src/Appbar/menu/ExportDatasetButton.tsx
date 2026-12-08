import SearchIcon from '@mui/icons-material/Search';
import StorageIcon from '@mui/icons-material/Storage';
import {
    Box,
    Checkbox,
    FormControlLabel,
    InputAdornment,
    Link,
    ListItemIcon,
    ListItemText,
    MenuItem,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { connect } from 'react-redux';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext.tsx';
import datasetApi from '../../api/dataset.ts';
import { dumpDataset } from '../../dump';
import { fromDump } from '../../selectors.ts';
import { FormDialog } from '../../ui';

type ExportDatasetButtonComponentProps = {
    dumpDataset(...args: unknown[]): unknown;
    loading?: boolean;
    disabled?: boolean;
    onDone(...args: unknown[]): unknown;
    choices: string[];
};

const linkSx = { fontSize: 14, verticalAlign: 'baseline' };

export const ExportDatasetButtonComponent = ({
    dumpDataset,
    loading,
    disabled,
    onDone,
    choices,
}: ExportDatasetButtonComponentProps) => {
    const { translate } = useTranslate();
    const [isOpen, setIsOpen] = useState(false);
    const [selectedFields, setSelectedFields] = useState(choices);
    const [search, setSearch] = useState('');

    const onClose = () => {
        setIsOpen(false);
        // the menu stays open: the dialog may open again from it
        setSearch('');
    };
    const shown = choices.filter((field) =>
        field.toLowerCase().includes(search.trim().toLowerCase()),
    );
    // keeps the order of the columns, whatever the order of the clicks
    const toggle = (field: string) =>
        setSelectedFields(
            choices.filter((choice) =>
                choice === field
                    ? !selectedFields.includes(choice)
                    : selectedFields.includes(choice),
            ),
        );

    return (
        <>
            <MenuItem
                key="export_raw_dataset"
                onClick={() => setIsOpen(true)}
                disabled={disabled}
            >
                <ListItemIcon>
                    <StorageIcon />
                </ListItemIcon>
                <ListItemText primary={translate('export_raw_dataset')} />
            </MenuItem>
            <FormDialog
                open={isOpen}
                onClose={onClose}
                maxWidth="sm"
                title={translate('what_data_do_you_want_to_export')}
                confirmLabel={translate('export_selected_columns', {
                    smart_count: selectedFields.length,
                })}
                isConfirmDisabled={!selectedFields.length || loading}
                onConfirm={() => {
                    dumpDataset(selectedFields);
                    onClose();
                    onDone();
                }}
            >
                <TextField
                    type="search"
                    size="small"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    // the menu behind the dialog would jump to the item
                    // starting with the letter typed, and keep it
                    onKeyDown={(event) => event.stopPropagation()}
                    placeholder={translate('export_search_column')}
                    inputProps={{
                        'aria-label': translate('export_search_column'),
                    }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                    }}
                />
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                    flexWrap="wrap"
                >
                    <Typography fontSize={14} color="text.secondary">
                        {translate('export_columns_selected', {
                            smart_count: selectedFields.length,
                            total: choices.length,
                        })}
                    </Typography>
                    <Stack direction="row" gap={2}>
                        <Link
                            component="button"
                            type="button"
                            onClick={() => setSelectedFields(choices)}
                            sx={linkSx}
                        >
                            {translate('select_all')}
                        </Link>
                        <Link
                            component="button"
                            type="button"
                            onClick={() => setSelectedFields([])}
                            sx={linkSx}
                        >
                            {translate('clear_all')}
                        </Link>
                    </Stack>
                </Stack>
                <Box
                    sx={{
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 2,
                        maxHeight: 320,
                        overflowY: 'auto',
                        py: 0.5,
                    }}
                >
                    {shown.map((field) => (
                        <FormControlLabel
                            key={field}
                            label={field}
                            control={
                                <Checkbox
                                    size="small"
                                    checked={selectedFields.includes(field)}
                                    onChange={() => toggle(field)}
                                />
                            }
                            slotProps={{ typography: { fontSize: 14 } }}
                            sx={{
                                display: 'flex',
                                m: 0,
                                px: 1,
                                '&:hover': { bgcolor: 'action.hover' },
                            }}
                        />
                    ))}
                    {shown.length === 0 && (
                        <Typography
                            fontSize={14}
                            color="text.secondary"
                            sx={{ px: 1.5, py: 1 }}
                        >
                            {translate('export_no_column')}
                        </Typography>
                    )}
                </Box>
            </FormDialog>
        </>
    );
};

// @ts-expect-error TS7006
export const ExportDatasetButtonWithFetch = (props) => {
    const [choices, setChoices] = useState(null);
    useEffect(() => {
        const fetchDataColumns = async () => {
            const { columns } = await datasetApi.getDatasetColumns();
            setChoices(
                // @ts-expect-error TS7031
                columns.map(({ key }) => key).filter((name) => name !== '_id'),
            );
        };
        fetchDataColumns();
    }, []);

    if (!choices) {
        return null;
    }

    return <ExportDatasetButtonComponent {...props} choices={choices} />;
};

export const ExportDatasetButton = connect(
    (state) => ({
        // @ts-expect-error TS2339
        loading: fromDump.isDumpLoading(state),
    }),
    {
        dumpDataset,
    },
)(ExportDatasetButtonWithFetch);
