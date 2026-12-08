import { useMemo, useState } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import {
    Box,
    Checkbox,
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

export const SCOPES = ['home', 'document', 'subRessource', 'facet', 'chart'];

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
    onToggleSearchable(field: SearchField): void;
    onToggleFacet(field: SearchField): void;
    isSavingSearchable?: boolean;
    savingFacetNames?: string[];
};

export default function SearchFieldsTable({
    fields,
    searchableNames,
    facetNames,
    onToggleSearchable,
    onToggleFacet,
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

            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell>
                            {translate('search_fields_column_field')}
                        </TableCell>
                        <TableCell>
                            {translate('search_fields_column_code')}
                        </TableCell>
                        <TableCell />
                        <TableCell align="center">
                            {translate('search_fields_search')}
                        </TableCell>
                        <TableCell align="center">
                            {translate('search_fields_facet')}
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
                            <TableCell>
                                <Typography variant="body2">
                                    {field.label}
                                </Typography>
                                {field.internalName && (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        fontStyle="italic"
                                    >
                                        {field.internalName}
                                    </Typography>
                                )}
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
                                    onChange={() => onToggleSearchable(field)}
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
                                    onChange={() => onToggleFacet(field)}
                                    inputProps={{
                                        'aria-label': `${translate('search_fields_facet')} ${field.label}`,
                                    }}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                    {visibleFields.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={5} align="center">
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
