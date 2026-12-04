import React, { useEffect, useMemo } from 'react';
import fieldApi from '../api/field';
import SearchAutocomplete from '@lodex/frontend-common/fields/SearchAutocomplete';

import CloudDoneIcon from '@mui/icons-material/CloudDone';
import FilterListIcon from '@mui/icons-material/FilterList';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import SearchIcon from '@mui/icons-material/Search';
import ViewListIcon from '@mui/icons-material/ViewList';
import {
    Box,
    Checkbox,
    List,
    ListItemButton,
    ListItemText,
    MenuItem,
    Stack,
    TextField,
} from '@mui/material';
import { connect } from 'react-redux';
import { compose } from 'recompose';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';

import { Overview, getFieldForSpecificScope, toast } from '@lodex/common';
import FieldRepresentation from '@lodex/frontend-common/fields/FieldRepresentation';
import { FormSection, FormSections, PageHeader } from '../ui';
import withInitialData from '../withInitialData';
import { usePatchFieldOverview } from './usePatchFieldOverview';
import { usePatchSortField } from './usePatchSortField';
import { usePatchSortOrder } from './usePatchSortOrder';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// @ts-expect-error TS7006
const getSearchableFields = (fields) =>
    // @ts-expect-error TS7006
    fields.filter((f) => f.searchable) || [];

// @ts-expect-error TS7006
const getFacetFields = (fields) => fields?.filter((f) => f.isFacet) || [];

// @ts-expect-error TS7006
const getResourceTitle = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.overview === Overview.RESOURCE_TITLE) || null;
// @ts-expect-error TS7006
const getResourceDescription = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.overview === Overview.RESOURCE_DESCRIPTION) || null;
// @ts-expect-error TS7006
const getResourceDetailFirst = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.overview === Overview.RESOURCE_DETAIL_1) || null;
// @ts-expect-error TS7006
const getResourceDetailSecond = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.overview === Overview.RESOURCE_DETAIL_2) || null;
// @ts-expect-error TS7006
const getResourceDetailThird = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.overview === Overview.RESOURCE_DETAIL_3) || null;
// @ts-expect-error TS7006
const getResourceSortField = (fields) =>
    // @ts-expect-error TS7006
    fields?.find((f) => f.isDefaultSortField) || null;
// @ts-expect-error TS7006
const getResourceSortOrder = (fields) =>
    getResourceSortField(fields)?.sortOrder || 'asc';

export type SearchFormProps = {
    fields: object[];
    loadField(...args: unknown[]): unknown;
};

export const SearchForm = ({ fields, loadField }: SearchFormProps) => {
    const { translate } = useTranslate();
    const fieldsResource = React.useMemo(
        () => getFieldForSpecificScope(fields, 'collection'),
        [fields],
    );

    const fieldsForResourceSyndication = React.useMemo(() => {
        const filteredFields = getFieldForSpecificScope(fields, 'collection');
        filteredFields?.unshift({
            label: translate('none'),
        });
        return filteredFields;
    }, [translate, fields]);

    const [searchInFields, setSearchInFields] = React.useState(
        getSearchableFields(fieldsResource),
    );

    const [facetChecked, setFacetChecked] = React.useState(
        getFacetFields(fieldsResource),
    );

    const {
        resourceTitle,
        resourceDescription,
        resourceDetailFirst,
        resourceDetailSecond,
        resourceDetailThird,
        resourceSortField,
        resourceSortOrder: initialResourceSortOrder,
        sortableFields,
    } = useMemo(() => {
        const resourceTitle = getResourceTitle(fieldsForResourceSyndication);
        const resourceDescription = getResourceDescription(
            fieldsForResourceSyndication,
        );
        const resourceDetailFirst = getResourceDetailFirst(
            fieldsForResourceSyndication,
        );
        const resourceDetailSecond = getResourceDetailSecond(
            fieldsForResourceSyndication,
        );
        const resourceDetailThird = getResourceDetailThird(
            fieldsForResourceSyndication,
        );

        const sortableFields = [
            resourceTitle,
            resourceDescription,
            resourceDetailFirst,
            resourceDetailSecond,
            resourceDetailThird,
        ].filter((field) => field);

        return {
            resourceTitle,
            resourceDescription,
            resourceDetailFirst,
            resourceDetailSecond,
            resourceDetailThird,
            resourceSortField: getResourceSortField(sortableFields),
            resourceSortOrder: getResourceSortOrder(sortableFields),
            sortableFields,
        };
    }, [fieldsForResourceSyndication]);

    const [resourceSortOrder, setResourceSortOrder] = React.useState(
        initialResourceSortOrder,
    );

    useEffect(() => {
        loadField();
    }, [loadField]);

    useEffect(() => {
        setFacetChecked(getFacetFields(fieldsResource));
        setSearchInFields(getSearchableFields(fieldsResource));
    }, [fieldsResource, setSearchInFields, setFacetChecked]);

    useEffect(() => {
        setResourceSortOrder(initialResourceSortOrder);
    }, [initialResourceSortOrder, setResourceSortOrder]);

    // We could lower the complexity with only one map. But it's more readable like this. And the performance is not a problem here.

    // @ts-expect-error TS7006
    const handleSearchInFieldsChange = async (event, value) => {
        setSearchInFields(value);
        const res = await fieldApi.patchSearchableFields(value);
        if (!res) {
            toast(translate('searchable_error'), {
                type: 'error',
            });
        }
    };

    const patchFieldOverviewMutation = usePatchFieldOverview();
    const patchSortFieldMutation = usePatchSortField();
    const patchSortOrderMutation = usePatchSortOrder();

    // @ts-expect-error TS7006
    const handleSResourceTitle = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_TITLE,
        });
    };
    // @ts-expect-error TS7006
    const handleSResourceDescription = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DESCRIPTION,
        });
    };

    // @ts-expect-error TS7006
    const handleSResourceDetailFirst = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_1,
        });
    };

    // @ts-expect-error TS7006
    const handleSResourceDetailSecond = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_2,
        });
    };
    // @ts-expect-error TS7006
    const handleSResourceDetailThird = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_3,
        });
    };

    const [isPending, setIsPending] = React.useState(false);

    useEffect(() => {
        let timer: number;
        const loading =
            patchFieldOverviewMutation.isLoading ||
            patchSortFieldMutation.isLoading ||
            patchSortOrderMutation.isLoading;

        if (loading) {
            timer = setTimeout(
                () => setIsPending(true),
                100,
            ) as unknown as number;
        } else {
            setIsPending(false);
        }

        return () => clearTimeout(timer);
    }, [
        patchFieldOverviewMutation.isLoading,
        patchSortFieldMutation.isLoading,
        patchSortOrderMutation.isLoading,
    ]);

    // @ts-expect-error TS7006
    const handleResourceSortFieldChange = async (_event, value) => {
        // @ts-expect-error TS2345
        patchSortFieldMutation.mutate({
            _id: value?._id,
            sortOrder: resourceSortOrder,
        });
    };

    // @ts-expect-error TS7006
    const handleResourceSortOrderChange = async (event) => {
        setResourceSortOrder(event.target.value);
        // @ts-expect-error TS2345
        patchSortOrderMutation.mutate({
            sortOrder: event.target.value,
        });
    };

    // @ts-expect-error TS7006
    const handleFacetCheckedChange = async (value) => {
        const currentIndex = facetChecked.findIndex(
            // @ts-expect-error TS7006
            (item) => item.name === value.name,
        );
        const oldChecked = [...facetChecked];
        const newChecked = [...facetChecked];

        if (currentIndex === -1) {
            newChecked.push(value);
        } else {
            newChecked.splice(currentIndex, 1);
        }

        setFacetChecked(newChecked);

        const { _id } = value;
        const res = await fieldApi.patchField({
            _id,
            isFacet: currentIndex === -1,
        });
        if (!res) {
            toast(translate('facet_error'), {
                type: 'error',
            });
            setFacetChecked(oldChecked);
        }
    };

    const syndicationSelect = (
        overview: number,
        label: string,
        value: unknown,
        // @ts-expect-error TS7006
        onChange: (event, value) => void,
    ) => (
        <SearchAutocomplete
            testId={`autocomplete_search_syndication_${overview}`}
            translation={translate(label)}
            fields={fieldsForResourceSyndication}
            onChange={onChange}
            // @ts-expect-error TS2322
            value={value}
            clearText={translate('clear')}
            isLoading={isPending}
        />
    );

    return (
        <Box>
            <PageHeader
                icon={<ManageSearchIcon color="primary" />}
                title={translate('search_page')}
                meta={
                    <Box
                        component="span"
                        sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                    >
                        <CloudDoneIcon sx={{ fontSize: 15 }} />
                        {translate('search_autosave')}
                    </Box>
                }
            />
            <Stack gap={2}>
                <FormSections>
                    <FormSection
                        title={translate('search_input')}
                        description={translate('search_input_description')}
                        icon={<SearchIcon />}
                    >
                        <SearchAutocomplete
                            testId="autocomplete_search_in_fields"
                            translation={translate('search_in_fields')}
                            fields={fieldsResource}
                            onChange={handleSearchInFieldsChange}
                            value={searchInFields}
                            multiple
                            clearText={translate('clear')}
                        />
                    </FormSection>
                </FormSections>
                <Box
                    sx={{
                        display: 'grid',
                        gap: 2,
                        alignItems: 'start',
                        gridTemplateColumns: {
                            xs: '1fr',
                            md: 'minmax(0, 2fr) minmax(0, 3fr)',
                        },
                    }}
                >
                    <FormSections>
                        <FormSection
                            title={
                                <>
                                    {translate('facets')}{' '}
                                    <Box
                                        component="span"
                                        sx={{
                                            ml: 0.5,
                                            px: 0.75,
                                            borderRadius: 2.5,
                                            fontSize: 11,
                                            fontWeight: 400,
                                            bgcolor: 'action.hover',
                                        }}
                                    >
                                        {facetChecked.length}
                                    </Box>
                                </>
                            }
                            description={translate('facets_description')}
                            icon={<FilterListIcon />}
                        >
                            <List
                                dense
                                disablePadding
                                sx={{
                                    maxHeight: 420,
                                    overflow: 'auto',
                                    mx: -1,
                                }}
                            >
                                {/*
                                 // @ts-expect-error TS7006 */}
                                {fieldsResource?.map((field) => {
                                    const labelId = `checkbox-list-label-${field.name}`;
                                    return (
                                        <ListItemButton
                                            key={field.name}
                                            onClick={() =>
                                                handleFacetCheckedChange(field)
                                            }
                                            sx={{ borderRadius: 1.5, py: 0.25 }}
                                        >
                                            <Checkbox
                                                edge="start"
                                                size="small"
                                                checked={
                                                    facetChecked.findIndex(
                                                        // @ts-expect-error TS7006
                                                        (item) =>
                                                            item.name ===
                                                            field.name,
                                                    ) !== -1
                                                }
                                                tabIndex={-1}
                                                disableRipple
                                                inputProps={{
                                                    'aria-labelledby': labelId,
                                                }}
                                                sx={{ p: 0.5, mr: 1 }}
                                            />
                                            <ListItemText
                                                id={labelId}
                                                primary={
                                                    <FieldRepresentation
                                                        field={field}
                                                    />
                                                }
                                                primaryTypographyProps={{
                                                    component: 'div',
                                                    fontSize: 13,
                                                }}
                                            />
                                        </ListItemButton>
                                    );
                                })}
                            </List>
                        </FormSection>
                    </FormSections>
                    <FormSections>
                        <FormSection
                            title={translate('search_syndication')}
                            description={translate(
                                'search_syndication_description',
                            )}
                            icon={<ViewListIcon />}
                        >
                            <Box
                                sx={{
                                    display: 'grid',
                                    gap: 1.5,
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: 'repeat(2, minmax(0, 1fr))',
                                    },
                                    '& > :first-of-type': {
                                        gridColumn: '1 / -1',
                                    },
                                }}
                            >
                                {syndicationSelect(
                                    Overview.RESOURCE_TITLE,
                                    'resource_title',
                                    resourceTitle,
                                    handleSResourceTitle,
                                )}
                                {/* Resource detail 3 is used as subtitle. */}
                                {syndicationSelect(
                                    Overview.RESOURCE_DETAIL_3,
                                    'resource_detail_third',
                                    resourceDetailThird,
                                    handleSResourceDetailThird,
                                )}
                                {syndicationSelect(
                                    Overview.RESOURCE_DESCRIPTION,
                                    'resource_description',
                                    resourceDescription,
                                    handleSResourceDescription,
                                )}
                                {syndicationSelect(
                                    Overview.RESOURCE_DETAIL_1,
                                    'resource_detail_first',
                                    resourceDetailFirst,
                                    handleSResourceDetailFirst,
                                )}
                                {syndicationSelect(
                                    Overview.RESOURCE_DETAIL_2,
                                    'resource_detail_second',
                                    resourceDetailSecond,
                                    handleSResourceDetailSecond,
                                )}
                                <SearchAutocomplete
                                    testId="autocomplete_resource_sort_field"
                                    translation={translate(
                                        'resource_sort_field',
                                    )}
                                    fields={sortableFields}
                                    onChange={handleResourceSortFieldChange}
                                    value={resourceSortField}
                                    clearText={translate('clear')}
                                    isLoading={isPending}
                                />
                                <TextField
                                    select
                                    label={translate('resource_sort_order')}
                                    value={resourceSortOrder}
                                    onChange={handleResourceSortOrderChange}
                                    disabled={isPending}
                                >
                                    <MenuItem value="asc">
                                        {translate('asc')}
                                    </MenuItem>
                                    <MenuItem value="desc">
                                        {translate('desc')}
                                    </MenuItem>
                                </TextField>
                            </Box>
                        </FormSection>
                    </FormSections>
                </Box>
            </Stack>
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => {
    return {
        // sort by label asc, on a copy: getFields is memoized and shared
        fields: [...fromFields.getFields(state)].sort((a, b) =>
            a.label.localeCompare(b.label),
        ),
    };
};

const mapDispatchToProps = {
    loadField,
};

export default compose(
    withInitialData,
    connect(mapStateToProps, mapDispatchToProps),
    // @ts-expect-error TS2345
)(SearchForm);
