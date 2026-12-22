import { useMemo, useState } from 'react';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
    Box,
    Checkbox,
    IconButton,
    InputAdornment,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';

import FieldInternalIcon from '@lodex/frontend-common/fields/FieldInternalIcon';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { sectionCardSx } from '../ui';

export type SearchField = {
    _id: string;
    name: string;
    label: string;
    internalName?: string;
    internalScopes?: string[];
};

export type FieldsTab = 'all' | 'search' | 'facet';

export const SCOPES = [
    'home',
    'document',
    'subRessource',
    'search',
    'facet',
    'chart',
];

const normalize = (text?: string | null) =>
    (text ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();

export const filterSearchFields = (
    fields: SearchField[],
    {
        query,
        tab,
        scopes,
        searchableNames,
        facetNames,
    }: {
        query: string;
        tab: FieldsTab;
        scopes: string[];
        searchableNames: string[];
        facetNames: string[];
    },
) => {
    const search = normalize(query.trim());
    return fields.filter(
        (field) =>
            (tab !== 'search' || searchableNames.includes(field.name)) &&
            (tab !== 'facet' || facetNames.includes(field.name)) &&
            (scopes.length === 0 ||
                scopes.some((scope) =>
                    field.internalScopes?.includes(scope),
                )) &&
            [field.label, field.name, field.internalName].some((text) =>
                normalize(text).includes(search),
            ),
    );
};

type SearchFieldsTableProps = {
    fields: SearchField[];
    searchableNames: string[];
    facetNames: string[];
    onSetSearchable(fields: SearchField[], searchable: boolean): void;
    onSetFacet(fields: SearchField[], isFacet: boolean): void;
    isSavingSearchable?: boolean;
    savingFacetNames?: string[];
};

export default function SearchFieldsTable({
    fields,
    searchableNames,
    facetNames,
    onSetSearchable,
    onSetFacet,
    isSavingSearchable = false,
    savingFacetNames = [],
}: SearchFieldsTableProps) {
    const { translate } = useTranslate();
    const [query, setQuery] = useState('');
    const [tab, setTab] = useState<FieldsTab>('all');
    const [scopes, setScopes] = useState<string[]>([]);

    const visibleFields = useMemo(
        () =>
            filterSearchFields(fields, {
                query,
                tab,
                scopes,
                searchableNames,
                facetNames,
            }),
        [fields, query, tab, scopes, searchableNames, facetNames],
    );

    const countOf = (names: string[]) =>
        fields.filter((field) => names.includes(field.name)).length;

    // The box of a column header checks or unchecks the rows on screen.
    const headerBox = (
        testId: string,
        names: string[],
        label: string,
        onSet: (fields: SearchField[], value: boolean) => void,
        isSaving: (field: SearchField) => boolean,
    ) => {
        const checkedCount = visibleFields.filter((field) =>
            names.includes(field.name),
        ).length;
        const allChecked =
            visibleFields.length > 0 && checkedCount === visibleFields.length;
        const toChange = visibleFields.filter(
            (field) => names.includes(field.name) === allChecked,
        );
        return (
            <Checkbox
                data-testid={testId}
                size="small"
                checked={allChecked}
                indeterminate={checkedCount > 0 && !allChecked}
                disabled={toChange.length === 0 || toChange.some(isSaving)}
                onChange={() => onSet(toChange, !allChecked)}
                inputProps={{
                    'aria-label': translate(
                        allChecked
                            ? 'search_fields_uncheck_all'
                            : 'search_fields_check_all',
                        { column: label },
                    ),
                }}
            />
        );
    };

    return (
        <Paper variant="outlined" sx={{ ...sectionCardSx, padding: 2 }}>
            <Box display="flex" gap={1} flexWrap="wrap" mb={1}>
                <TextField
                    data-testid="search-fields-filter"
                    size="small"
                    sx={{ flex: '1 1 300px' }}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={translate('search_fields_filter_placeholder')}
                    inputProps={{
                        'aria-label': translate(
                            'search_fields_filter_placeholder',
                        ),
                    }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                        endAdornment: query && (
                            <InputAdornment position="end">
                                <IconButton
                                    size="small"
                                    edge="end"
                                    aria-label={translate('clear')}
                                    onClick={() => setQuery('')}
                                >
                                    <ClearIcon fontSize="small" />
                                </IconButton>
                            </InputAdornment>
                        ),
                    }}
                />
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    color="primary"
                    value={tab}
                    onChange={(_event, value) => value && setTab(value)}
                >
                    <ToggleButton value="all">
                        {translate('search_fields_all')} {fields.length}
                    </ToggleButton>
                    <ToggleButton value="search">
                        {translate('search_fields_search')}{' '}
                        {countOf(searchableNames)}
                    </ToggleButton>
                    <ToggleButton value="facet">
                        {translate('facets')} {countOf(facetNames)}
                    </ToggleButton>
                </ToggleButtonGroup>
                <ToggleButtonGroup
                    size="small"
                    color="primary"
                    value={scopes}
                    onChange={(_event, value) => setScopes(value)}
                    aria-label={translate('search_fields_scope_filter')}
                >
                    {SCOPES.map((scope) => (
                        <ToggleButton
                            key={scope}
                            value={scope}
                            aria-label={translate(`${scope}_tooltip`)}
                        >
                            {/*
                             // @ts-expect-error TS2322 */}
                            <FieldInternalIcon scope={scope} fontSize="small" />
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
            </Box>

            {/* fixed widths: the columns stay put whatever rows are shown */}
            <Table
                size="small"
                sx={{
                    tableLayout: 'fixed',
                    '& td': { overflowWrap: 'anywhere' },
                }}
            >
                <TableHead>
                    <TableRow>
                        <TableCell>
                            {translate('search_fields_column_field')}
                        </TableCell>
                        <TableCell>{translate('internalName')}</TableCell>
                        <TableCell sx={{ width: 100 }}>
                            {translate('search_fields_column_code')}
                        </TableCell>
                        <TableCell sx={{ width: 110 }} />
                        <TableCell align="center" sx={{ width: 110 }}>
                            {translate('search_fields_search')}
                            <br />
                            {headerBox(
                                'check-all-searchable',
                                searchableNames,
                                translate('search_fields_search'),
                                onSetSearchable,
                                () => isSavingSearchable,
                            )}
                        </TableCell>
                        <TableCell align="center" sx={{ width: 110 }}>
                            {translate('search_fields_facet')}
                            <br />
                            {headerBox(
                                'check-all-facet',
                                facetNames,
                                translate('search_fields_facet'),
                                onSetFacet,
                                // One batch at a time: each save reads the
                                // whole published dataset.
                                () => savingFacetNames.length > 0,
                            )}
                        </TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {visibleFields.map((field) => (
                        <TableRow
                            key={field._id}
                            data-field-label={field.label}
                            hover
                        >
                            <TableCell>{field.label}</TableCell>
                            <TableCell
                                sx={{
                                    color: 'text.secondary',
                                    fontStyle: 'italic',
                                }}
                            >
                                {field.internalName}
                            </TableCell>
                            <TableCell
                                sx={{
                                    fontFamily: 'monospace',
                                    color: 'info.main',
                                }}
                            >
                                {field.name}
                            </TableCell>
                            <TableCell sx={{ color: 'text.secondary' }}>
                                {field.internalScopes?.map((scope) => (
                                    <FieldInternalIcon
                                        key={scope}
                                        scope={scope}
                                        // @ts-expect-error TS2322
                                        fontSize="small"
                                    />
                                ))}
                            </TableCell>
                            <TableCell align="center">
                                <Checkbox
                                    data-testid="toggle-searchable"
                                    disabled={isSavingSearchable}
                                    checked={searchableNames.includes(
                                        field.name,
                                    )}
                                    onChange={(event) =>
                                        onSetSearchable(
                                            [field],
                                            event.target.checked,
                                        )
                                    }
                                    inputProps={{
                                        'aria-label': `${translate('search_fields_search')} ${field.label}`,
                                    }}
                                />
                            </TableCell>
                            <TableCell align="center">
                                <Checkbox
                                    data-testid="toggle-facet"
                                    disabled={savingFacetNames.includes(
                                        field.name,
                                    )}
                                    checked={facetNames.includes(field.name)}
                                    onChange={(event) =>
                                        onSetFacet(
                                            [field],
                                            event.target.checked,
                                        )
                                    }
                                    inputProps={{
                                        'aria-label': `${translate('search_fields_facet')} ${field.label}`,
                                    }}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                    {visibleFields.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={6} align="center">
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {translate('search_fields_empty')}
                                </Typography>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </Paper>
    );
}
