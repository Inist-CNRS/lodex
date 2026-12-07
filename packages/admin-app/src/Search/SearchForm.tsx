import React, { useEffect, useMemo } from 'react';
import fieldApi from '../api/field';
import SearchAutocomplete from '@lodex/frontend-common/fields/SearchAutocomplete';

import {
    Button,
    Paper,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { Box } from '@mui/system';
import { connect, useDispatch, useStore } from 'react-redux';
import { compose } from 'recompose';
import {
    configureFieldSuccess,
    loadField,
} from '@lodex/frontend-common/fields/reducer';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import type { SharedState } from '@lodex/frontend-common/sharedReducers';

import { Overview, getFieldForSpecificScope, toast } from '@lodex/common';
import withInitialData from '../withInitialData';
import SearchFieldsTable, { type SearchField } from './SearchFieldsTable';
import { ResultPreview } from './ResultPreview';
import { fromPublicationPreview } from '../selectors';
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
    previewLines?: Record<string, unknown>[];
    loadField(...args: unknown[]): unknown;
};

export const SearchForm = ({
    fields,
    previewLines = [],
    loadField,
}: SearchFormProps) => {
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
        setResourceSortOrder(initialResourceSortOrder);
    }, [initialResourceSortOrder, setResourceSortOrder]);

    // The checkboxes read the fields of the store, which every toggle updates
    // at once: a local copy would be reset by any store change.
    const searchableNames = useMemo(
        // @ts-expect-error TS7006
        () => getSearchableFields(fieldsResource).map((field) => field.name),
        [fieldsResource],
    );
    const facetNames = useMemo(
        // @ts-expect-error TS7006
        () => getFacetFields(fieldsResource).map((field) => field.name),
        [fieldsResource],
    );

    const dispatch = useDispatch();
    const store = useStore<SharedState>();
    // From the latest state, so that reverting a failed save of a field keeps
    // what changed meanwhile on the other fields. No admin saga listens to
    // configureFieldSuccess: it only replaces the field in the store.
    const setFieldProps = (name: string, props: object) => {
        const field = fromFields.getFieldByName(store.getState(), name);
        dispatch(configureFieldSuccess({ field: { ...field, ...props } }));
    };

    // The api takes the whole list: one save at a time keeps their order.
    const [isSavingSearchable, setIsSavingSearchable] = React.useState(false);

    const handleSearchableToggle = async (field: SearchField) => {
        const searchable = !searchableNames.includes(field.name);
        setFieldProps(field.name, { searchable });
        setIsSavingSearchable(true);
        const res = await fieldApi.patchSearchableFields(
            fieldsResource.filter(
                // @ts-expect-error TS7006
                (item) =>
                    item.name === field.name ? searchable : item.searchable,
            ),
        );
        setIsSavingSearchable(false);
        if (!res) {
            toast(translate('searchable_error'), {
                type: 'error',
            });
            setFieldProps(field.name, { searchable: !searchable });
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

    const handleResourceSortOrderChange = (
        _event: unknown,
        sortOrder: 'asc' | 'desc' | null,
    ) => {
        // a click on the selected button unselects it: keep the current order
        if (!sortOrder) {
            return;
        }
        setResourceSortOrder(sortOrder);
        // @ts-expect-error TS2345
        patchSortOrderMutation.mutate({ sortOrder });
    };

    const handleFacetToggle = async (field: SearchField) => {
        const isFacet = !facetNames.includes(field.name);
        setFieldProps(field.name, { isFacet });
        const res = await fieldApi.patchField({ _id: field._id, isFacet });
        if (!res) {
            toast(translate('facet_error'), {
                type: 'error',
            });
            setFieldProps(field.name, { isFacet: !isFacet });
        }
    };

    const sections = [
        { id: 'search-fields', label: translate('search_fields_section') },
        { id: 'result-display', label: translate('result_display_section') },
    ];

    return (
        <Box>
            <Typography
                variant="overline"
                color="primary"
                fontWeight="bold"
                component="p"
            >
                {translate('display')}
            </Typography>
            <Typography variant="h5" component="h1" mb={2}>
                {translate('search_page')}
            </Typography>

            <Box
                display="grid"
                gridTemplateColumns="200px minmax(0, 1fr)"
                gap={3}
                alignItems="start"
            >
                <Box
                    component="nav"
                    position="sticky"
                    top={16}
                    display="flex"
                    flexDirection="column"
                    aria-label={translate('search_page')}
                >
                    {sections.map(({ id, label }) => (
                        <Button
                            key={id}
                            color="inherit"
                            sx={{
                                justifyContent: 'flex-start',
                                textTransform: 'none',
                            }}
                            onClick={() =>
                                document
                                    .getElementById(id)
                                    ?.scrollIntoView({ behavior: 'smooth' })
                            }
                        >
                            {label}
                        </Button>
                    ))}
                </Box>

                <Box display="flex" flexDirection="column" gap={3}>
                    <Box
                        component="section"
                        id="search-fields"
                        sx={{ scrollMarginTop: 16 }}
                    >
                        <SearchFieldsTable
                            fields={fieldsResource}
                            searchableNames={searchableNames}
                            facetNames={facetNames}
                            onToggleSearchable={handleSearchableToggle}
                            onToggleFacet={handleFacetToggle}
                            isSavingSearchable={isSavingSearchable}
                        />
                    </Box>

                    <Paper
                        component="section"
                        id="result-display"
                        variant="outlined"
                        sx={{ padding: 2, scrollMarginTop: 16 }}
                    >
                        <Typography variant="h6" component="h2">
                            {translate('result_display_section')}
                        </Typography>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            mb={2}
                        >
                            {translate('result_display_help')}
                        </Typography>
                        <Box display="flex" flexDirection="column" gap={2}>
                            <SearchAutocomplete
                                testId={`autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`}
                                translation={translate('slot_title')}
                                fields={fieldsForResourceSyndication}
                                onChange={handleSResourceTitle}
                                value={resourceTitle}
                                clearText={translate('clear')}
                                isLoading={isPending}
                            />
                            {/* Resource detail 3 is used as subtitle. */}
                            <SearchAutocomplete
                                testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_3}`}
                                translation={translate('slot_subtitle')}
                                fields={fieldsForResourceSyndication}
                                onChange={handleSResourceDetailThird}
                                value={resourceDetailThird}
                                clearText={translate('clear')}
                                isLoading={isPending}
                            />
                            <SearchAutocomplete
                                testId={`autocomplete_search_syndication_${Overview.RESOURCE_DESCRIPTION}`}
                                translation={translate('slot_description')}
                                fields={fieldsForResourceSyndication}
                                onChange={handleSResourceDescription}
                                value={resourceDescription}
                                clearText={translate('clear')}
                                isLoading={isPending}
                            />
                            <Box display="flex" gap={2}>
                                <SearchAutocomplete
                                    testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_1}`}
                                    translation={translate('slot_detail_1')}
                                    fields={fieldsForResourceSyndication}
                                    onChange={handleSResourceDetailFirst}
                                    value={resourceDetailFirst}
                                    clearText={translate('clear')}
                                    isLoading={isPending}
                                />
                                <SearchAutocomplete
                                    testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_2}`}
                                    translation={translate('slot_detail_2')}
                                    fields={fieldsForResourceSyndication}
                                    onChange={handleSResourceDetailSecond}
                                    value={resourceDetailSecond}
                                    clearText={translate('clear')}
                                    isLoading={isPending}
                                />
                            </Box>
                            <Box display="flex" gap={2} alignItems="center">
                                <SearchAutocomplete
                                    testId="autocomplete_resource_sort_field"
                                    translation={translate(
                                        'resource_sort_default',
                                    )}
                                    fields={sortableFields}
                                    onChange={handleResourceSortFieldChange}
                                    value={resourceSortField}
                                    clearText={translate('clear')}
                                    isLoading={isPending}
                                />
                                <ToggleButtonGroup
                                    exclusive
                                    size="small"
                                    color="primary"
                                    value={resourceSortOrder}
                                    onChange={handleResourceSortOrderChange}
                                    disabled={isPending}
                                    aria-label={translate(
                                        'resource_sort_order',
                                    )}
                                    sx={{ flexShrink: 0 }}
                                >
                                    <ToggleButton value="asc">
                                        ↑ {translate('asc')}
                                    </ToggleButton>
                                    <ToggleButton value="desc">
                                        ↓ {translate('desc')}
                                    </ToggleButton>
                                </ToggleButtonGroup>
                            </Box>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                mt={-1}
                            >
                                {translate('resource_sort_hint')}
                            </Typography>
                        </Box>
                        <Box mt={3}>
                            <ResultPreview
                                lines={previewLines}
                                slotFields={{
                                    title: resourceTitle,
                                    subtitle: resourceDetailThird,
                                    description: resourceDescription,
                                    detail1: resourceDetailFirst,
                                    detail2: resourceDetailSecond,
                                }}
                            />
                        </Box>
                    </Paper>
                </Box>
            </Box>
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
        previewLines: fromPublicationPreview.getPublicationPreview(state),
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
