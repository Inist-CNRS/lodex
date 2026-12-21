import React, { useEffect, useMemo } from 'react';
import fieldApi from '../api/field';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';

import {
    ButtonBase,
    Paper,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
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
import { PageHeader, sectionCardSx } from '../ui';
import { APPBAR_HEIGHT } from '../ui/layout';
import withInitialData from '../withInitialData';
import SearchFieldsTable, { type SearchField } from './SearchFieldsTable';
import { ResultPreview } from './ResultPreview';
import { SlotAutocomplete } from './SlotAutocomplete';
import { fromPublicationPreview } from '../selectors';
import { usePatchFieldOverview } from './usePatchFieldOverview';
import { usePatchSortField } from './usePatchSortField';
import { usePatchSortOrder } from './usePatchSortOrder';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { LinesSelect } from '@lodex/frontend-common/formats/utils/components/LinesSelect';
import {
    toLines,
    type LinesKey,
} from '@lodex/frontend-common/formats/utils/lines';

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

const SECTION_IDS = ['search-fields', 'result-display'];
// below the sticky app bar
const SECTION_OFFSET = APPBAR_HEIGHT + 24;

// The section whose top went past the top of the page, or the last one once
// the page is scrolled to its bottom.
const useCurrentSection = () => {
    const [currentSection, setCurrentSection] = React.useState(SECTION_IDS[0]);

    useEffect(() => {
        const onScroll = (event: Event) => {
            const scroller =
                event.target === document
                    ? document.scrollingElement
                    : event.target;
            if (
                !(scroller instanceof Element) ||
                !scroller.contains(document.getElementById(SECTION_IDS[0]))
            ) {
                return;
            }
            if (
                scroller.scrollTop + scroller.clientHeight >=
                scroller.scrollHeight - 2
            ) {
                setCurrentSection(SECTION_IDS[SECTION_IDS.length - 1]);
                return;
            }
            const passed = SECTION_IDS.filter(
                (id) =>
                    (document.getElementById(id)?.getBoundingClientRect().top ??
                        Infinity) <= 120,
            );
            setCurrentSection(passed.at(-1) ?? SECTION_IDS[0]);
        };
        document.addEventListener('scroll', onScroll, {
            capture: true,
            passive: true,
        });
        return () =>
            document.removeEventListener('scroll', onScroll, {
                capture: true,
            });
    }, []);

    return [currentSection, setCurrentSection] as const;
};

const SlotLabel = ({
    htmlFor,
    children,
}: {
    htmlFor: string;
    children: React.ReactNode;
}) => (
    <Typography
        component="label"
        htmlFor={htmlFor}
        variant="body2"
        color="text.secondary"
        sx={{ whiteSpace: 'nowrap' }}
    >
        {children}
    </Typography>
);

const SectionHeading = ({ title, help }: { title: string; help: string }) => (
    <Box mb={1.5}>
        <Typography
            component="h2"
            sx={{ fontSize: 18, fontWeight: 600, color: 'text.primary' }}
        >
            {title}
        </Typography>
        <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            {help}
        </Typography>
    </Box>
);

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

    const handleSearchableChange = async (
        changed: SearchField[],
        searchable: boolean,
    ) => {
        const names = changed.map((field) => field.name);
        names.forEach((name) => setFieldProps(name, { searchable }));
        setIsSavingSearchable(true);
        const res = await fieldApi.patchSearchableFields(
            fieldsResource.filter(
                // @ts-expect-error TS7006
                (item) =>
                    names.includes(item.name) ? searchable : item.searchable,
            ),
        );
        setIsSavingSearchable(false);
        if (!res) {
            toast(translate('searchable_error'), {
                type: 'error',
            });
            // the server saves the flags before indexing them: a failed save
            // may have stored them anyway, so show what the server has
            loadField();
        }
    };

    const patchFieldOverviewMutation = usePatchFieldOverview();
    const patchSortFieldMutation = usePatchSortField();
    const patchSortOrderMutation = usePatchSortOrder();

    // The lines of a slot are stored on its field. The two details share
    // theirs: they are side by side.
    const slotLines = toLines({
        title: resourceTitle?.overviewLines,
        subtitle: resourceDetailThird?.overviewLines,
        summary: resourceDescription?.overviewLines,
        details: (resourceDetailFirst ?? resourceDetailSecond)?.overviewLines,
    });
    const slotsByLinesKey = {
        title: [[Overview.RESOURCE_TITLE, resourceTitle]],
        subtitle: [[Overview.RESOURCE_DETAIL_3, resourceDetailThird]],
        summary: [[Overview.RESOURCE_DESCRIPTION, resourceDescription]],
        details: [
            [Overview.RESOURCE_DETAIL_1, resourceDetailFirst],
            [Overview.RESOURCE_DETAIL_2, resourceDetailSecond],
        ],
    } as Record<LinesKey, [number, { _id: string } | null][]>;

    const handleLines = (key: LinesKey) => (overviewLines: number) =>
        slotsByLinesKey[key].forEach(([overview, field]) => {
            if (field) {
                // @ts-expect-error TS2345
                patchFieldOverviewMutation.mutate({
                    _id: field._id,
                    overview,
                    overviewLines,
                });
            }
        });

    const linesLabelKeys: Record<LinesKey, string> = {
        title: 'slot_title',
        subtitle: 'slot_subtitle',
        summary: 'slot_description',
        details: 'slot_details',
    };
    const renderLinesSelect = (key: LinesKey) => (
        <LinesSelect
            ariaLabel={`${translate('max_lines')} – ${translate(linesLabelKeys[key])}`}
            value={slotLines[key]}
            onChange={handleLines(key)}
            // stored on the field: none without a field in the slot
            disabled={!slotsByLinesKey[key].some(([, field]) => field)}
        />
    );

    // @ts-expect-error TS7006
    const handleSResourceTitle = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_TITLE,
            overviewLines: slotLines.title,
        });
    };
    // @ts-expect-error TS7006
    const handleSResourceDescription = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DESCRIPTION,
            overviewLines: slotLines.summary,
        });
    };

    // @ts-expect-error TS7006
    const handleSResourceDetailFirst = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_1,
            overviewLines: slotLines.details,
        });
    };

    // @ts-expect-error TS7006
    const handleSResourceDetailSecond = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_2,
            overviewLines: slotLines.details,
        });
    };
    // @ts-expect-error TS7006
    const handleSResourceDetailThird = async (_event, value) => {
        // @ts-expect-error TS2345
        patchFieldOverviewMutation.mutate({
            _id: value?._id,
            overview: Overview.RESOURCE_DETAIL_3,
            overviewLines: slotLines.subtitle,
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

    // Each facet save republishes the facets of its field (delete, then
    // insert): two saves of one field at once would store its values twice.
    const [savingFacetNames, setSavingFacetNames] = React.useState<string[]>(
        [],
    );

    // ponytail: one save at a time, each one reads the whole published
    // dataset; a bulk facet route if checking many fields gets too slow
    const handleFacetChange = async (
        changed: SearchField[],
        isFacet: boolean,
    ) => {
        changed.forEach((field) => setFieldProps(field.name, { isFacet }));
        setSavingFacetNames((names) => [
            ...names,
            ...changed.map((field) => field.name),
        ]);
        let failed = false;
        for (const field of changed) {
            // A throw must not leave the rest of the column locked.
            const res = await fieldApi
                .patchField({ _id: field._id, isFacet })
                .catch(() => null);
            setSavingFacetNames((names) =>
                names.filter((name) => name !== field.name),
            );
            if (!res) {
                failed = true;
                setFieldProps(field.name, { isFacet: !isFacet });
            }
        }
        if (failed) {
            toast(translate('facet_error'), {
                type: 'error',
            });
        }
    };

    const [currentSection, setCurrentSection] = useCurrentSection();
    const sections = [
        {
            id: 'search-fields',
            label: translate('search_fields_section'),
            summary: translate('search_menu_fields_summary', {
                count: fieldsResource.length,
                search: searchableNames.length,
                facets: facetNames.length,
            }),
        },
        {
            id: 'result-display',
            label: translate('result_display_section'),
            summary: translate('search_menu_result_summary', {
                count: sortableFields.length,
                sort: resourceSortField?.label ?? translate('sort_relevance'),
            }),
        },
    ];

    return (
        <Box>
            <Box
                display="grid"
                gridTemplateColumns={{
                    xs: 'minmax(0, 1fr)',
                    md: '200px minmax(0, 1fr)',
                }}
                gap={3}
                alignItems="start"
            >
                <Box
                    component="nav"
                    position="sticky"
                    top={SECTION_OFFSET}
                    // phones: one column, the anchors would only push the form down
                    display={{ xs: 'none', md: 'flex' }}
                    flexDirection="column"
                    gap={0.5}
                    aria-label={translate('search_page')}
                >
                    {sections.map(({ id, label, summary }) => (
                        <ButtonBase
                            key={id}
                            aria-current={
                                id === currentSection ? 'true' : undefined
                            }
                            sx={(theme) => ({
                                display: 'block',
                                textAlign: 'left',
                                borderRadius: 1.5,
                                paddingX: 2,
                                paddingY: 1,
                                backgroundColor:
                                    id === currentSection
                                        ? alpha(
                                              theme.palette.primary.main,
                                              0.12,
                                          )
                                        : 'transparent',
                                '&:hover': {
                                    backgroundColor: alpha(
                                        theme.palette.primary.main,
                                        0.06,
                                    ),
                                },
                            })}
                            onClick={() => {
                                setCurrentSection(id);
                                document
                                    .getElementById(id)
                                    ?.scrollIntoView({ behavior: 'smooth' });
                            }}
                        >
                            <Typography variant="body2" fontWeight={600}>
                                {label}
                            </Typography>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                display="block"
                            >
                                {summary}
                            </Typography>
                        </ButtonBase>
                    ))}
                </Box>

                <Box display="flex" flexDirection="column" gap={3}>
                    <PageHeader
                        icon={<ManageSearchIcon color="primary" />}
                        title={translate('search_page')}
                        meta={
                            <Box
                                component="span"
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                }}
                            >
                                <CloudDoneIcon sx={{ fontSize: 15 }} />
                                {translate('search_autosave')}
                            </Box>
                        }
                    />
                    <Box
                        component="section"
                        id="search-fields"
                        sx={{ scrollMarginTop: SECTION_OFFSET }}
                    >
                        <SectionHeading
                            title={translate('search_fields_section')}
                            help={translate('search_fields_help')}
                        />
                        <SearchFieldsTable
                            fields={fieldsResource}
                            searchableNames={searchableNames}
                            facetNames={facetNames}
                            onSetSearchable={handleSearchableChange}
                            onSetFacet={handleFacetChange}
                            isSavingSearchable={isSavingSearchable}
                            savingFacetNames={savingFacetNames}
                        />
                    </Box>

                    <Box
                        component="section"
                        id="result-display"
                        sx={{ scrollMarginTop: SECTION_OFFSET }}
                    >
                        <SectionHeading
                            title={translate('result_display_section')}
                            help={translate('result_display_help')}
                        />
                        <Paper
                            variant="outlined"
                            sx={{ ...sectionCardSx, padding: 2 }}
                        >
                            <Box
                                display="grid"
                                gridTemplateColumns="max-content minmax(0, 1fr)"
                                columnGap={2}
                                rowGap={1.5}
                                alignItems="center"
                            >
                                <SlotLabel htmlFor="slot-title">
                                    {translate('slot_title')}
                                </SlotLabel>
                                <Box display="flex" gap={1} alignItems="center">
                                    <SlotAutocomplete
                                        id="slot-title"
                                        testId={`autocomplete_search_syndication_${Overview.RESOURCE_TITLE}`}
                                        fields={fieldsForResourceSyndication}
                                        onChange={handleSResourceTitle}
                                        value={resourceTitle}
                                        clearText={translate('clear')}
                                        isLoading={isPending}
                                    />
                                    {renderLinesSelect('title')}
                                </Box>
                                {/* Resource detail 3 is used as subtitle. */}
                                <SlotLabel htmlFor="slot-subtitle">
                                    {translate('slot_subtitle')}
                                </SlotLabel>
                                <Box display="flex" gap={1} alignItems="center">
                                    <SlotAutocomplete
                                        id="slot-subtitle"
                                        testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_3}`}
                                        fields={fieldsForResourceSyndication}
                                        onChange={handleSResourceDetailThird}
                                        value={resourceDetailThird}
                                        clearText={translate('clear')}
                                        isLoading={isPending}
                                    />
                                    {renderLinesSelect('subtitle')}
                                </Box>
                                <SlotLabel htmlFor="slot-description">
                                    {translate('slot_description')}
                                </SlotLabel>
                                <Box display="flex" gap={1} alignItems="center">
                                    <SlotAutocomplete
                                        id="slot-description"
                                        testId={`autocomplete_search_syndication_${Overview.RESOURCE_DESCRIPTION}`}
                                        fields={fieldsForResourceSyndication}
                                        onChange={handleSResourceDescription}
                                        value={resourceDescription}
                                        clearText={translate('clear')}
                                        isLoading={isPending}
                                    />
                                    {renderLinesSelect('summary')}
                                </Box>
                                <SlotLabel htmlFor="slot-detail-1">
                                    {translate('slot_detail_1')}
                                </SlotLabel>
                                <Box display="flex" gap={2} alignItems="center">
                                    <SlotAutocomplete
                                        id="slot-detail-1"
                                        testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_1}`}
                                        fields={fieldsForResourceSyndication}
                                        onChange={handleSResourceDetailFirst}
                                        value={resourceDetailFirst}
                                        clearText={translate('clear')}
                                        isLoading={isPending}
                                    />
                                    <SlotLabel htmlFor="slot-detail-2">
                                        {translate('slot_detail_2')}
                                    </SlotLabel>
                                    <SlotAutocomplete
                                        id="slot-detail-2"
                                        testId={`autocomplete_search_syndication_${Overview.RESOURCE_DETAIL_2}`}
                                        fields={fieldsForResourceSyndication}
                                        onChange={handleSResourceDetailSecond}
                                        value={resourceDetailSecond}
                                        clearText={translate('clear')}
                                        isLoading={isPending}
                                    />
                                    {renderLinesSelect('details')}
                                </Box>
                                <SlotLabel htmlFor="slot-sort">
                                    {translate('resource_sort_default')}
                                </SlotLabel>
                                <Box display="flex" gap={1} alignItems="center">
                                    <SlotAutocomplete
                                        id="slot-sort"
                                        testId="autocomplete_resource_sort_field"
                                        placeholder={translate(
                                            'resource_sort_none',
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
                                    gridColumn={2}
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
                                    slotLines={slotLines}
                                />
                            </Box>
                        </Paper>
                    </Box>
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
