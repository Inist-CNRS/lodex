import { useEffect, useId, useState, type ReactNode } from 'react';
import { connect, useDispatch } from 'react-redux';
import { compose, withProps } from 'recompose';

import ChatBubbleIcon from '@mui/icons-material/ChatBubble';
import HubIcon from '@mui/icons-material/Hub';
import FileCopyOutlinedIcon from '@mui/icons-material/FileCopyOutlined';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import TuneIcon from '@mui/icons-material/Tune';
import ViewQuiltIcon from '@mui/icons-material/ViewQuilt';
import {
    alpha,
    Box,
    Breadcrumbs,
    Button,
    ButtonBase,
    Link,
    Paper,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import isEqual from 'lodash/isEqual';
import { Link as RouterLink } from 'react-router-dom';

import {
    loadField,
    lodexFieldFormChange,
    removeField,
    saveField as saveFieldAction,
} from '@lodex/frontend-common/fields/reducer';

import { withRouter } from 'react-router';
import {
    SCOPE_DATASET,
    SCOPE_DOCUMENT,
    SCOPE_GRAPHIC,
    toast,
} from '@lodex/common';
import { FORMATS } from '@lodex/frontend-common/formats/getFormat';
import { isValidFormat } from '@lodex/frontend-common/formats/FormatSettings';
import { hideAddColumns } from '../../parsing';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import TabAnnotations from './TabAnnotations';
import TabDisplay from './TabDisplay';
import TabGeneral from './TabGeneral';
import { ValuePreviewToggleContext } from '../sourceValue/ValuePreviewToggle';
import TabSemantics from './TabSemantics';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import fieldApi from '../../api/field';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type {
    Field,
    PreviewLine,
    Transformer,
} from '@lodex/frontend-common/fields/types';
import { useSelector } from 'react-redux';
import type { State } from '../../reducers';
import { fromFieldPreview } from '../../selectors';
import {
    ActionDock,
    DeleteButton,
    FormPage,
    stackedFieldsSx,
    ValuePreview,
    WithAside,
    topBarActionsSx,
} from '../../ui';
import { GET_SOURCE_VALUE_FROM_TRANSFORMERS } from '../sourceValue/SourceValueToggle';

// the values of the form: the field and what it is edited with
export type FieldValues = Field & {
    transformers?: Transformer[];
    display?: boolean;
    annotable?: boolean;
};

const labelBySource: Record<string, string> = {
    arbitrary: 'arbitrary_value',
    routine: 'routine_value',
    precomputed: 'precomputed_processing',
    fromColumns: 'from_columns',
    fromColumnsForSubRessource: 'from_columns',
    fromSubresource: 'from_subresource',
};

// What a section holds, under its name in the navigation
export const getSectionSummaries = (
    values: FieldValues,
    translate: (key: string) => string,
) => {
    const { source, value } = GET_SOURCE_VALUE_FROM_TRANSFORMERS(
        values.transformers ?? null,
        !!values.subresourceId,
    );
    const columns =
        source === 'fromColumns' || source === 'fromColumnsForSubRessource'
            ? (value as string[] | null)?.filter(Boolean).join(', ')
            : '';
    const formatName =
        FORMATS.find((format) => format.componentName === values.format?.name)
            ?.name || 'no_format';
    return {
        general: [
            translate(labelBySource[source] ?? 'no_value_source'),
            columns,
        ],
        display: [
            values.display === false ? translate('hidden') : '',
            translate(formatName),
            values.width ? `${values.width} %` : '',
        ],
        annotations: [
            translate(
                values.annotable === false
                    ? 'annotations_disabled'
                    : 'annotations_enabled',
            ),
        ],
        semantics: [
            values.scheme
                ? values.scheme.split(/[/#]/).pop()
                : translate('no_scheme'),
        ],
    };
};

type Section = {
    key: 'general' | 'display' | 'annotations' | 'semantics';
    // kept for the E2E tests
    id: string;
    label: string;
    icon: ReactNode;
    content: ReactNode;
};

// The sections of the field, each with a summary of what it holds: a column on
// wide screens, a scrolling row on phones
const SectionNav = ({
    sections,
    current,
    onChange,
    summaries,
}: {
    sections: Section[];
    current: Section['key'];
    onChange(key: Section['key']): void;
    summaries: Record<Section['key'], (string | undefined)[]>;
}) => {
    const { translate } = useTranslate();
    const summaryId = useId();
    return (
        <Stack
            role="tablist"
            aria-label={translate('field_sections')}
            aria-orientation="vertical"
            direction={{ xs: 'row', md: 'column' }}
            gap={0.5}
            sx={{
                p: 0.75,
                backgroundColor: 'grey.50',
                borderRight: { xs: 0, md: 1 },
                borderBottom: { xs: 1, md: 0 },
                // per breakpoint, after the responsive borders that reset it
                borderColor: { xs: 'divider', md: 'divider' },
                overflowX: { xs: 'auto', md: 'visible' },
            }}
        >
            {sections.map((section) => {
                const isCurrent = section.key === current;
                return (
                    <ButtonBase
                        key={section.key}
                        id={section.id}
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={section.label}
                        aria-describedby={`${summaryId}-${section.key}`}
                        onClick={() => onChange(section.key)}
                        sx={{
                            justifyContent: 'flex-start',
                            alignItems: 'flex-start',
                            gap: 1.25,
                            px: 1.25,
                            py: 1,
                            borderRadius: 1.5,
                            textAlign: 'left',
                            flexShrink: 0,
                            border: 1,
                            borderColor: isCurrent ? 'divider' : 'transparent',
                            backgroundColor: isCurrent
                                ? 'common.white'
                                : 'transparent',
                            boxShadow: isCurrent
                                ? '0 1px 2px rgba(0,0,0,.06)'
                                : 'none',
                            '&:hover': {
                                backgroundColor: isCurrent
                                    ? 'common.white'
                                    : (theme) =>
                                          alpha(
                                              theme.palette.common.black,
                                              0.04,
                                          ),
                            },
                            '& > svg': {
                                fontSize: 18,
                                mt: 0.125,
                                color: isCurrent
                                    ? 'primary.dark'
                                    : 'text.secondary',
                            },
                        }}
                    >
                        {section.icon}
                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                sx={{
                                    fontSize: 16,
                                    fontWeight: 600,
                                    color: 'text.primary',
                                }}
                            >
                                {section.label}
                            </Typography>
                            <Typography
                                id={`${summaryId}-${section.key}`}
                                sx={{
                                    display: { xs: 'none', md: 'block' },
                                    fontSize: 13,
                                    color: 'text.secondary',
                                    maxWidth: 180,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                }}
                            >
                                {summaries[section.key]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </Typography>
                        </Box>
                    </ButtonBase>
                );
            })}
        </Stack>
    );
};

// A value of the preview, as text: undefined is shown, not dropped
const formatPreviewValue = (value: unknown) =>
    value === undefined
        ? 'undefined'
        : JSON.stringify(value, (_key, v) =>
              v === undefined ? '__undefined' : v,
          ).replace(/"__undefined"/g, 'undefined');

const useFieldPreviewLines = (fieldName: string, scope?: string) =>
    useSelector((state: State) => {
        const lines: PreviewLine[] = fromFieldPreview.getFieldPreview(state);
        // a dataset field has one value
        return (scope === SCOPE_DATASET ? lines.slice(0, 1) : lines).map(
            (line) => formatPreviewValue(line[fieldName]),
        );
    }, isEqual);

const pageLabelOf = (filter?: string, subresourceId?: string) => {
    if (filter === SCOPE_DATASET) return 'home';
    if (filter === SCOPE_GRAPHIC) return 'graph_pages';
    if (filter === SCOPE_DOCUMENT) {
        return subresourceId ? 'subresources' : 'main_resource';
    }
    return 'page_layout';
};

interface FieldEditionWizardComponentProps {
    currentEditedField?: Field;
    fields?: Field[];
    fieldsFromFilter?: Field[];
    filter?: string;
    saveField(...args: unknown[]): unknown;
    handleHideExistingColumns(...args: unknown[]): unknown;
    fieldName?: string;
    history?: {
        push(...args: unknown[]): unknown;
    };
    isFieldsLoading: boolean;
}

const FieldEditionWizardComponent = ({
    currentEditedField,
    fields,
    fieldsFromFilter,
    filter,
    saveField,
    handleHideExistingColumns,
    fieldName,
    history,
    isFieldsLoading,
}: FieldEditionWizardComponentProps) => {
    const { translate } = useTranslate();

    // handle page loading before the field has started loading
    const [isInitialized, setIsInitialized] = useState(false);

    useEffect(() => {
        if (isInitialized) {
            return;
        }
        if (isFieldsLoading) {
            setIsInitialized(true);
        }
    }, [isInitialized, setIsInitialized, isFieldsLoading]);
    useEffect(() => {
        if (!fieldName) {
            // @ts-expect-error TS18048
            history.push(`/display/${filter}`);
            return;
        }

        if (isInitialized && !isFieldsLoading && !currentEditedField) {
            toast(translate('no_field', { fieldName }), {
                type: 'error',
            });
            // @ts-expect-error TS18048
            history.push(`/display/${filter}`);
        }
        if (
            currentEditedField &&
            // @ts-expect-error TS7006
            !fieldsFromFilter.some((f) => f.name === currentEditedField.name)
        ) {
            toast(translate('no_field_in_scope', { fieldName, filter }), {
                type: 'error',
            });
            // @ts-expect-error TS18048
            history.push(`/display/${filter}`);
        }
    }, [
        fieldName,
        currentEditedField,
        filter,
        isInitialized,
        isFieldsLoading,
        fieldsFromFilter,
        history,
        translate,
    ]);

    const dispatch = useDispatch();

    const formMethods = useForm({
        values: currentEditedField,
    });
    useEffect(
        () =>
            formMethods.subscribe({
                formState: {
                    values: true,
                },
                callback: ({ values }) => {
                    dispatch(lodexFieldFormChange({ values }));
                },
            }),
        [formMethods.subscribe],
    );

    const backPath = `/display/${filter}${
        filter === SCOPE_DOCUMENT && currentEditedField?.subresourceId
            ? `/subresource/${currentEditedField.subresourceId}`
            : ''
    }`;

    const handleCancel = () => {
        handleHideExistingColumns();
        // @ts-expect-error TS18048
        history.push(backPath);
    };

    const handleSave = () => {
        // Enter in a field submits too
        if (!isValidFormat(formMethods.getValues('format'))) {
            return;
        }
        saveField({
            field: currentEditedField,
            filter,
            values: formMethods.getValues(),
        });
        handleHideExistingColumns();
    };

    if (!currentEditedField) return null;

    return (
        <FormProvider {...formMethods}>
            <FieldForm
                field={currentEditedField}
                fields={fields}
                filter={filter}
                backPath={backPath}
                onSubmit={formMethods.handleSubmit(handleSave)}
                onSave={handleSave}
                onCancel={handleCancel}
                onReset={() => formMethods.reset()}
                onRemove={() =>
                    dispatch(removeField({ field: currentEditedField, filter }))
                }
                onDuplicate={async () => {
                    const response = await fieldApi.duplicateField({
                        fieldId: currentEditedField._id,
                    });
                    if (!response) {
                        toast(translate('duplicate_field_error'), {
                            type: 'error',
                        });
                        return;
                    }
                    dispatch(loadField());
                    toast(translate('duplicate_field_success'), {
                        type: 'success',
                    });
                }}
            />
        </FormProvider>
    );
};

type FieldFormProps = {
    field: Field;
    fields?: Field[];
    filter?: string;
    backPath: string;
    onSubmit(): void;
    onSave(): void;
    onCancel(): void;
    onReset(): void;
    onRemove(): void;
    onDuplicate(): void;
};

// Inside the form provider: the summaries, the preview and the dock follow the
// edited values
const FieldForm = ({
    field,
    fields,
    filter,
    backPath,
    onSubmit,
    onSave,
    onCancel,
    onReset,
    onRemove,
    onDuplicate,
}: FieldFormProps) => {
    const { translate } = useTranslate();
    const [currentSection, setCurrentSection] =
        useState<Section['key']>('general');
    // closed at first: the settings get the whole width
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const values = useWatch() as FieldValues;
    const summaries = getSectionSummaries(values, translate);
    const previewLines = useFieldPreviewLines(field.name, filter);
    // the preview only makes sense for values taken from columns
    const { source, value: sourceValue } = GET_SOURCE_VALUE_FROM_TRANSFORMERS(
        values.transformers ?? null,
        !!field.subresourceId,
    );
    const isFromColumns =
        source === 'fromColumns' || source === 'fromColumnsForSubRessource';
    const sourceColumns = isFromColumns
        ? (sourceValue as string[] | null)?.filter(Boolean) ?? []
        : [];
    // a new field can be saved as it is
    const isDirty = field.name === 'new' || !isEqual(field, values);

    const sections: Section[] = [
        {
            key: 'general' as const,
            id: 'tab-general',
            label: translate('field_wizard_tab_identity'),
            icon: <TuneIcon />,
            content: (
                <TabGeneral
                    subresourceUri={field.subresourceId}
                    arbitraryMode={[SCOPE_DATASET, SCOPE_GRAPHIC].includes(
                        // @ts-expect-error TS2345
                        filter,
                    )}
                />
            ),
        },
        {
            key: 'display' as const,
            id: 'tab-display',
            label: translate('field_wizard_tab_display'),
            icon: <ViewQuiltIcon />,
            content: (
                <TabDisplay
                    // @ts-expect-error TS2322
                    filter={filter}
                    // @ts-expect-error TS2322
                    fields={fields}
                    subresourceId={field.subresourceId}
                />
            ),
        },
        {
            key: 'annotations' as const,
            id: 'tab-annotations',
            label: translate('field_wizard_tab_annotations'),
            icon: <ChatBubbleIcon />,
            content: <TabAnnotations />,
        },
        // no semantics for a subresource field
        ...(field.subresourceId
            ? []
            : [
                  {
                      key: 'semantics' as const,
                      id: 'tab-semantics',
                      label: translate('field_wizard_tab_semantic'),
                      icon: <HubIcon />,
                      content: <TabSemantics currentEditedField={field} />,
                  },
              ]),
    ];
    const section =
        sections.find(({ key }) => key === currentSection) ?? sections[0];

    // the sections and the settings of the one shown
    const settings = (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 2.5,
                overflow: 'hidden',
                // as tall as the page, however little the section holds
                alignSelf: 'stretch',
                display: 'grid',
                gridTemplateColumns: {
                    xs: 'minmax(0, 1fr)',
                    md: '220px minmax(0, 1fr)',
                },
            }}
        >
            <SectionNav
                sections={sections}
                current={section.key}
                onChange={setCurrentSection}
                summaries={summaries}
            />
            <Box
                id="field_form"
                role="tabpanel"
                aria-labelledby={section.id}
                sx={{
                    p: { xs: 1.5, sm: 2.5 },
                    minWidth: 0,
                    ...stackedFieldsSx,
                }}
            >
                <Typography
                    component="h2"
                    sx={{ fontSize: 18, fontWeight: 600, mb: 2 }}
                >
                    {section.label}
                </Typography>
                {/* inputs and button groups at most as wide as the label input */}
                <Stack gap={2.5} sx={{ maxWidth: 640 }}>
                    {section.content}
                </Stack>
            </Box>
        </Paper>
    );

    return (
        <ValuePreviewToggleContext.Provider
            value={
                isFromColumns
                    ? {
                          isOpen: isPreviewOpen,
                          toggle: () => setIsPreviewOpen(!isPreviewOpen),
                      }
                    : null
            }
        >
            <FormPage
                className="wizard"
                fillHeight
                onSubmit={onSubmit}
                dock={
                    <ActionDock
                        isDirty={isDirty}
                        // a new field has nothing to go back to: cancel leaves
                        onCancel={field.name === 'new' ? onCancel : onReset}
                        onSave={onSave}
                        // the format settings say what is wrong
                        isSaveDisabled={!isValidFormat(values.format)}
                        idleAction={
                            <Button
                                variant="outlined"
                                className="btn-exit-column-edition"
                                onClick={onCancel}
                            >
                                {translate('back')}
                            </Button>
                        }
                    />
                }
            >
                {/* the breadcrumb names the page and the field: no header
                repeating them above the settings */}
                <Stack
                    direction="row"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1.5}
                    mb={2}
                    sx={topBarActionsSx}
                >
                    <Breadcrumbs
                        separator={<NavigateNextIcon fontSize="small" />}
                        sx={{
                            flex: '1 1 240px',
                            minWidth: 0,
                            fontSize: 16,
                            color: 'text.secondary',
                        }}
                    >
                        <Link
                            component={RouterLink}
                            to={backPath}
                            underline="hover"
                            color="primary.dark"
                        >
                            {translate(
                                pageLabelOf(filter, field.subresourceId),
                            )}
                        </Link>
                        <Stack
                            component="h1"
                            direction="row"
                            alignItems="center"
                            gap={0.75}
                            sx={{
                                m: 0,
                                fontSize: 'inherit',
                                fontWeight: 500,
                                color: 'text.primary',
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {values.label || translate('new_field')}
                            {values.display === false && (
                                <Tooltip title={translate('hidden')}>
                                    <VisibilityOffIcon
                                        aria-label={translate('hidden')}
                                        sx={{
                                            fontSize: 18,
                                            color: 'text.secondary',
                                        }}
                                    />
                                </Tooltip>
                            )}
                        </Stack>
                    </Breadcrumbs>
                    {field.name !== 'new' && (
                        <Button
                            color="inherit"
                            variant="outlined"
                            size="small"
                            startIcon={<FileCopyOutlinedIcon />}
                            onClick={onDuplicate}
                            sx={{ borderColor: 'divider', flexShrink: 0 }}
                        >
                            {translate('duplicate')}
                        </Button>
                    )}
                    {field.name !== 'uri' && field.name !== 'new' && (
                        <DeleteButton
                            onConfirm={onRemove}
                            confirmTitle={translate('remove_field')}
                        />
                    )}
                </Stack>

                {/* the height left above the dock: one stretched row */}
                <Box sx={{ flex: 1, display: 'grid', gridTemplateRows: '1fr' }}>
                    {isFromColumns && isPreviewOpen ? (
                        // the values of the column(s), beside the settings
                        <WithAside
                            aside={
                                <ValuePreview
                                    // the same title as for the precomputations
                                    title={
                                        sourceColumns.length
                                            ? translate(
                                                  'precomputed_preview_title',
                                                  {
                                                      columns:
                                                          sourceColumns.join(
                                                              ', ',
                                                          ),
                                                  },
                                              )
                                            : translate(
                                                  'precomputed_preview_empty_title',
                                              )
                                    }
                                    lines={previewLines}
                                    onClose={() => setIsPreviewOpen(false)}
                                />
                            }
                        >
                            {settings}
                        </WithAside>
                    ) : (
                        settings
                    )}
                </Box>
            </FormPage>
        </ValuePreviewToggleContext.Provider>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state, { match, filter }) => {
    const { fieldName } = match.params;
    const currentEditedField = fromFields.getFieldByName(state, fieldName);

    return {
        currentEditedField,
        fieldName,
        fields: currentEditedField
            ? fromFields
                  .getFieldsExceptField(state, currentEditedField)
                  .sort((a, b) =>
                      a.label
                          ?.toLowerCase()
                          .localeCompare(b.label?.toLowerCase()),
                  )
            : null,
        fieldsFromFilter: fromFields.getOntologyFields(state, filter),
        isFieldsLoading: fromFields.isLoading(state),
    };
};

const mapDispatchToProps = {
    saveField: saveFieldAction,
    handleHideExistingColumns: hideAddColumns,
};

export default compose(
    withRouter,
    connect(mapStateToProps, mapDispatchToProps),
    // @ts-expect-error TS7031
    withProps(({ currentEditedField, filter }) => {
        const fieldFilterAttributes = filter
            ? {
                  scope: filter,
                  display: currentEditedField
                      ? currentEditedField.display
                      : true,
              }
            : {};

        return {
            initialValues: {
                ...currentEditedField,
                ...fieldFilterAttributes,
                annotable: currentEditedField?.annotable ?? true,
                enableAnnotationKindCorrection:
                    currentEditedField?.enableAnnotationKindCorrection ?? true,
                enableAnnotationKindAddition:
                    currentEditedField?.enableAnnotationKindAddition ?? true,
                enableAnnotationKindRemoval:
                    currentEditedField?.enableAnnotationKindRemoval ?? true,
                annotationFormat:
                    currentEditedField?.annotationFormat ?? 'text',
                annotationFormatListKind:
                    currentEditedField?.annotationFormatListKind ?? 'single',
                annotationFormatListSupportsNewValues:
                    currentEditedField?.annotationFormatListSupportsNewValues ??
                    true,
            },
        };
    }),
    // @ts-expect-error TS2345
)(FieldEditionWizardComponent);
