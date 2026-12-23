import React, { useEffect, useMemo } from 'react';
import fieldApi from '../api/field';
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
import { connect } from 'react-redux';
import { compose } from 'recompose';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';

import { Overview, getFieldForSpecificScope, toast } from '@lodex/common';
import { ActionDock, DockPage, PageHeader, sectionCardSx } from '../ui';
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

type Slot = 'title' | 'subtitle' | 'description' | 'detail1' | 'detail2';
type SlotField = {
    _id: string;
    name: string;
    label: string;
    overviewLines?: number;
} | null;
type SortOrder = 'asc' | 'desc';
type Draft = {
    searchable: string[];
    facets: string[];
    slots: Record<Slot, SlotField>;
    sortField: SlotField;
    sortOrder: SortOrder;
    lines: Record<LinesKey, number>;
};

const SLOTS: Slot[] = [
    'title',
    'subtitle',
    'description',
    'detail1',
    'detail2',
];
// the subtitle is stored as the third detail
const OVERVIEW_OF_SLOT: Record<Slot, number> = {
    title: Overview.RESOURCE_TITLE,
    subtitle: Overview.RESOURCE_DETAIL_3,
    description: Overview.RESOURCE_DESCRIPTION,
    detail1: Overview.RESOURCE_DETAIL_1,
    detail2: Overview.RESOURCE_DETAIL_2,
};
// the lines of a slot are stored on its field; the two details share theirs:
// they are side by side
const LINES_KEY_OF_SLOT: Record<Slot, LinesKey> = {
    title: 'title',
    subtitle: 'subtitle',
    description: 'summary',
    detail1: 'details',
    detail2: 'details',
};
const LINES_SLOTS: Record<LinesKey, Slot[]> = {
    title: ['title'],
    subtitle: ['subtitle'],
    summary: ['description'],
    details: ['detail1', 'detail2'],
};

const isSameSet = (a: string[], b: string[]) =>
    a.length === b.length && a.every((item) => b.includes(item));

const isSameDraft = (a: Draft, b: Draft) =>
    isSameSet(a.searchable, b.searchable) &&
    isSameSet(a.facets, b.facets) &&
    SLOTS.every((slot) => a.slots[slot]?._id === b.slots[slot]?._id) &&
    a.sortField?._id === b.sortField?._id &&
    a.sortOrder === b.sortOrder &&
    (Object.keys(a.lines) as LinesKey[]).every(
        (key) => a.lines[key] === b.lines[key],
    );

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

    // what is saved, from the fields of the store
    const saved = useMemo(() => {
        const slots: Record<Slot, SlotField> = {
            title: getResourceTitle(fieldsForResourceSyndication),
            subtitle: getResourceDetailThird(fieldsForResourceSyndication),
            description: getResourceDescription(fieldsForResourceSyndication),
            detail1: getResourceDetailFirst(fieldsForResourceSyndication),
            detail2: getResourceDetailSecond(fieldsForResourceSyndication),
        };
        const sortable = Object.values(slots).filter(Boolean);
        return {
            // @ts-expect-error TS7006
            searchable: getSearchableFields(fieldsResource).map((f) => f.name),
            // @ts-expect-error TS7006
            facets: getFacetFields(fieldsResource).map((f) => f.name),
            slots,
            sortField: getResourceSortField(sortable) as SlotField,
            sortOrder: getResourceSortOrder(sortable) as SortOrder,
            lines: toLines({
                title: slots.title?.overviewLines,
                subtitle: slots.subtitle?.overviewLines,
                summary: slots.description?.overviewLines,
                details: (slots.detail1 ?? slots.detail2)?.overviewLines,
            }),
        } as Draft;
    }, [fieldsForResourceSyndication, fieldsResource]);

    useEffect(() => {
        loadField();
    }, [loadField]);

    // the changes, applied only by "Save"; none: what is saved
    const [draft, setDraft] = React.useState<Draft | null>(null);
    const current = draft ?? saved;
    const update = (change: Partial<Draft>) =>
        setDraft((previous) => ({ ...(previous ?? saved), ...change }));
    const setSlot = (slot: Slot, field: SlotField) =>
        update({ slots: { ...current.slots, [slot]: field } });
    const isDirty = !!draft && !isSameDraft(draft, saved);
    const [isSaving, setIsSaving] = React.useState(false);

    const {
        title: resourceTitle,
        subtitle: resourceDetailThird,
        description: resourceDescription,
        detail1: resourceDetailFirst,
        detail2: resourceDetailSecond,
    } = current.slots;
    const sortableFields = Object.values(current.slots).filter(
        (field): field is NonNullable<SlotField> => !!field,
    );
    // the sort field must be one of the slots
    const resourceSortField =
        sortableFields.find(({ _id }) => _id === current.sortField?._id) ??
        null;
    const resourceSortOrder = current.sortOrder;
    const searchableNames = current.searchable;
    const facetNames = current.facets;
    const slotLines = current.lines;

    const handleSearchableChange = (
        changed: SearchField[],
        searchable: boolean,
    ) => {
        const names = changed.map((field) => field.name);
        update({
            searchable: searchable
                ? [...new Set([...current.searchable, ...names])]
                : current.searchable.filter((name) => !names.includes(name)),
        });
    };

    const handleFacetChange = (changed: SearchField[], isFacet: boolean) => {
        const names = changed.map((field) => field.name);
        update({
            facets: isFacet
                ? [...new Set([...current.facets, ...names])]
                : current.facets.filter((name) => !names.includes(name)),
        });
    };

    const patchFieldOverviewMutation = usePatchFieldOverview();
    const patchSortFieldMutation = usePatchSortField();
    const patchSortOrderMutation = usePatchSortOrder();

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
            onChange={(lines: number) =>
                update({ lines: { ...current.lines, [key]: lines } })
            }
            // stored on the field: none without a field in the slot
            disabled={
                isSaving ||
                !LINES_SLOTS[key].some((slot) => current.slots[slot])
            }
        />
    );

    // @ts-expect-error TS7006
    const onSlotChange = (slot: Slot) => (_event, value) =>
        // "None" is the item without a name
        setSlot(slot, value?.name ? value : null);

    // @ts-expect-error TS7006
    const handleResourceSortFieldChange = (_event, value) =>
        update({ sortField: value ?? null });

    const handleResourceSortOrderChange = (
        _event: unknown,
        sortOrder: SortOrder | null,
    ) => {
        // a click on the selected button unselects it: keep the current order
        if (!sortOrder) {
            return;
        }
        update({ sortOrder });
    };

    // the changes, one save at a time: the api takes the whole list of the
    // searchable fields, and two saves of one facet would store its values twice
    const handleSave = async () => {
        if (!draft) {
            return;
        }
        setIsSaving(true);
        let failed = false;
        try {
            if (!isSameSet(draft.searchable, saved.searchable)) {
                const res = await fieldApi
                    .patchSearchableFields(
                        fieldsResource.filter(
                            // @ts-expect-error TS7006
                            (item) => draft.searchable.includes(item.name),
                        ),
                    )
                    .catch(() => null);
                if (!res) {
                    toast(translate('searchable_error'), { type: 'error' });
                }
            }
            for (const field of fieldsResource as {
                _id: string;
                name: string;
            }[]) {
                const isFacet = draft.facets.includes(field.name);
                if (isFacet === saved.facets.includes(field.name)) {
                    continue;
                }
                const res = await fieldApi
                    .patchField({ _id: field._id, isFacet })
                    .catch(() => null);
                failed = failed || !res;
            }
            for (const slot of SLOTS) {
                const field = draft.slots[slot];
                const linesKey = LINES_KEY_OF_SLOT[slot];
                if (
                    field?._id === saved.slots[slot]?._id &&
                    (!field || draft.lines[linesKey] === saved.lines[linesKey])
                ) {
                    continue;
                }
                // @ts-expect-error TS2345
                await patchFieldOverviewMutation.mutateAsync({
                    _id: field?._id,
                    overview: OVERVIEW_OF_SLOT[slot],
                    overviewLines: draft.lines[linesKey],
                });
            }
            const savedSortField = saved.sortField?._id;
            if (resourceSortField?._id !== savedSortField) {
                // @ts-expect-error TS2345
                await patchSortFieldMutation.mutateAsync({
                    _id: resourceSortField?._id,
                    sortOrder: draft.sortOrder,
                });
            } else if (draft.sortOrder !== saved.sortOrder) {
                // @ts-expect-error TS2345
                await patchSortOrderMutation.mutateAsync({
                    sortOrder: draft.sortOrder,
                });
            }
        } catch {
            failed = true;
        } finally {
            if (failed) {
                toast(translate('facet_error'), { type: 'error' });
            }
            // what the server has now, whatever failed
            loadField();
            setDraft(null);
            setIsSaving(false);
        }
    };

    const isPending = isSaving;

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
        <DockPage
            dock={
                <ActionDock
                    isDirty={isDirty}
                    onCancel={() => setDraft(null)}
                    onSave={handleSave}
                    isSaveDisabled={isSaving}
                    isCancelDisabled={isSaving}
                    shouldConfirmLeave={isDirty && !isSaving}
                />
            }
        >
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
                        icon={
                            <ManageSearchIcon
                                color="primary"
                                sx={{ fontSize: '1.25em' }}
                            />
                        }
                        title={translate('search_page')}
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
                            isSavingSearchable={isSaving}
                            savingFacetNames={isSaving ? facetNames : []}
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
                                // label, selector, then its lines or order:
                                // every selector starts and ends at the same place
                                gridTemplateColumns="max-content minmax(0, 1fr) minmax(120px, max-content)"
                                columnGap={2}
                                rowGap={1.5}
                                alignItems="center"
                            >
                                {(
                                    [
                                        [
                                            'title',
                                            'slot-title',
                                            'slot_title',
                                            'title',
                                        ],
                                        [
                                            'subtitle',
                                            'slot-subtitle',
                                            'slot_subtitle',
                                            'subtitle',
                                        ],
                                        [
                                            'description',
                                            'slot-description',
                                            'slot_description',
                                            'summary',
                                        ],
                                        [
                                            'detail1',
                                            'slot-detail-1',
                                            'slot_detail_1',
                                            'details',
                                        ],
                                        [
                                            'detail2',
                                            'slot-detail-2',
                                            'slot_detail_2',
                                            null,
                                        ],
                                    ] as [
                                        Slot,
                                        string,
                                        string,
                                        LinesKey | null,
                                    ][]
                                ).map(([slot, id, labelKey, linesKey]) => (
                                    <React.Fragment key={slot}>
                                        <SlotLabel htmlFor={id}>
                                            {translate(labelKey)}
                                        </SlotLabel>
                                        <SlotAutocomplete
                                            id={id}
                                            testId={`autocomplete_search_syndication_${OVERVIEW_OF_SLOT[slot]}`}
                                            fields={
                                                fieldsForResourceSyndication
                                            }
                                            onChange={onSlotChange(slot)}
                                            value={current.slots[slot]}
                                            clearText={translate('clear')}
                                            isLoading={isPending}
                                        />
                                        {/* the second detail shares the lines
                                            of the first one */}
                                        {linesKey ? (
                                            renderLinesSelect(linesKey)
                                        ) : (
                                            <span />
                                        )}
                                    </React.Fragment>
                                ))}
                                <SlotLabel htmlFor="slot-sort">
                                    {translate('resource_sort_default')}
                                </SlotLabel>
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
        </DockPage>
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
