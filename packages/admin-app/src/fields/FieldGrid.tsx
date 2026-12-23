import { Box, IconButton, Stack, Tooltip } from '@mui/material';
import copy from 'copy-to-clipboard';
import compose from 'lodash/flowRight';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import GridLayout from 'react-grid-layout';
// @ts-expect-error TS7016
import 'react-grid-layout/css/styles.css';
import { connect } from 'react-redux';
import { useMeasure } from 'react-use';

import {
    FileCopy as FileCopyIcon,
    Settings as SettingsIcon,
    Visibility as VisibilityIcon,
    VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';

import DragIndicatorIcon from '@mui/icons-material/DragIndicator';

import { useDidUpdateEffect } from '@lodex/frontend-common/utils/useDidUpdateEffect';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { NoField } from './NoField';

import {
    changePositions,
    loadField,
    saveFieldFromData,
} from '@lodex/frontend-common/fields/reducer';

import { useHistory, useLocation } from 'react-router';
import { getDisplayPath, toast } from '@lodex/common';
import fieldApi from '../api/field';
import FieldRepresentation from '@lodex/frontend-common/fields/FieldRepresentation';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { State } from '../reducers';

const ROOT_PADDING = 16;

const styles = {
    root: {
        padding: `${ROOT_PADDING}px}`,
        border: '1px dashed #ccc',
        borderRadius: '5px',
        overflow: 'hidden',
        display: 'flex',
        flexFlow: 'row wrap',
    },
    layoutContainer: {
        display: 'flex',
        flex: 1,
    },
    property: {
        borderWidth: '1px',
        borderRadius: '3px',
        textAlign: 'center',
        fontWeight: 'bold',
        color: '#444',
        '&:hover': {
            background: '#efefef',
            // display the duplicate icon and the settings icon
            '& .MuiIconButton-root, & .MuiSvgIcon-root, & .MuiCheckbox-root': {
                opacity: 1,
            },
        },
        padding: '8px',
    },
    propertyHandle: {
        cursor: '-webkit-grab',
        margin: '0 5px',
        flex: 1,
        textAlign: 'left',
    },
    fieldChildren: {
        pointerEvents: 'none',
    },
    otherIcon: {
        opacity: 0,
    },
};

export const getEditFieldRedirectUrl = (
    fieldName: string | undefined,
    scope: string,
    owner: { subresourceId?: string; pageId?: string } = {},
) => `${getDisplayPath(scope, owner)}/edit/${fieldName}`;

// @ts-expect-error TS7006
const scrollToField = (fieldLabel) => {
    setTimeout(() => {
        const field = document.querySelector(`[aria-label="${fieldLabel}"]`);
        field?.scrollIntoView({
            behavior: 'smooth',
            block: 'end',
        });
    }, 200);
};

// @ts-expect-error TS7006
const layoutFromItems = (items) => {
    const result = items
        // @ts-expect-error TS7006
        .sort((a, b) => a.position - b.position)
        .reduce(
            // @ts-expect-error TS7006
            (acc, curr) => {
                if (acc.currXOffset + curr.width > 10) {
                    acc.currLine++;
                    acc.currXOffset = 0;
                }

                acc.layout.push({
                    i: curr.id,
                    x: acc.currXOffset,
                    y: curr.position + acc.currLine,
                    w: curr.width,
                    h: 1,
                    isBounded: true,
                });

                acc.currXOffset += curr.width;

                return acc;
            },
            { layout: [], currXOffset: 0, currLine: 0 },
        );

    return result.layout;
};

// @ts-expect-error TS7006
const itemsFromLayout = (layout) =>
    layout
        // @ts-expect-error TS7006
        .sort((a, b) => (a.y === b.y ? a.x - b.x : a.y - b.y))
        // @ts-expect-error TS7006
        .map((item, index) => ({
            id: item.i,
            width: item.w,
            position: index + 1,
        }));

type FieldGridItemProps = {
    field: {
        name: string;
        label: string;
        _id: string;
        display?: boolean;
    };
    completedField?: {
        name: string;
        label: string;
    };
    isFieldsLoading?: boolean;
    isFieldSelected: boolean;
    handleToggleSelectedField(...args: unknown[]): unknown;
    handleDuplicateField(...args: unknown[]): unknown;
    handleToggleFieldVisibility(...args: unknown[]): unknown;
};

const FieldGridItem = connect(
    (
        state: State,
        {
            field,
        }: {
            field: { name: string; label: string; _id: string };
        },
    ) => ({
        completedField: fromFields.getCompletedField(state, field),
    }),
)(({
    field,
    completedField,
    isFieldsLoading,
    isFieldSelected,
    handleToggleSelectedField,
    handleDuplicateField,
    handleToggleFieldVisibility,
}: FieldGridItemProps) => {
    const { translate } = useTranslate();
    const rowCount = useMemo(() => {
        let rowCount = 2;
        if (completedField) {
            rowCount++;
        }
        // @ts-expect-error TS2339
        if (field.internalScopes || field.internalName) {
            rowCount++;
        }
        return rowCount;
    }, [field, completedField]);

    // @ts-expect-error TS7006
    const handleCopyToClipboard = (event, text) => {
        // Only copy to clipboard if the user clicks on the field name
        if (event.target.firstChild.nodeName !== '#text') {
            return;
        }

        event.stopPropagation();
        event.preventDefault();

        copy(text);
        toast(translate('fieldidentifier_copied_clipboard'), {
            type: 'success',
        });
    };

    return (
        <Box
            display="grid"
            gridTemplateColumns="1fr"
            gridTemplateRows={`repeat(${rowCount}, 1fr)`}
            alignItems="center"
            height="100%"
            width="100%"
        >
            <Stack direction="row" gap="1rem" alignItems="center">
                <Box onClick={(e) => handleCopyToClipboard(e, field.name)}>
                    <FieldRepresentation
                        field={field}
                        isFieldSelected={isFieldSelected}
                        handleToggleSelectedField={handleToggleSelectedField}
                        showNotAnnotableIcon
                    />
                </Box>
            </Stack>

            {completedField && (
                <Box
                    sx={{
                        width: '100%',
                        display: 'block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        textWrap: 'nowrap',
                        textAlign: 'left',
                    }}
                >
                    <Tooltip
                        enterDelay={300}
                        placement="top"
                        arrow
                        title={translate('completes_field_X', {
                            field: completedField.label,
                        })}
                    >
                        <span>
                            {translate('completes_field_X', {
                                field: completedField.label,
                            })}
                        </span>
                    </Tooltip>
                </Box>
            )}

            <Box
                sx={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'row',
                    gap: 0.25,
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                }}
            >
                <IconButton color="primary" size="small">
                    <DragIndicatorIcon sx={styles.otherIcon} />
                </IconButton>

                <Tooltip title={translate('duplicate_field_tooltip')}>
                    <IconButton
                        sx={styles.otherIcon}
                        onClick={handleDuplicateField}
                        aria-label={`duplicate-${field.label}`}
                        disabled={isFieldsLoading}
                        color="primary"
                        size="small"
                        disableRipple
                    >
                        <FileCopyIcon />
                    </IconButton>
                </Tooltip>
                <Tooltip
                    title={translate(
                        field.display ? 'hide_field' : 'show_field',
                    )}
                >
                    <IconButton
                        sx={styles.otherIcon}
                        onClick={handleToggleFieldVisibility}
                        aria-label={`${field.display ? 'hide' : 'show'}-${field.label}`}
                        disabled={isFieldsLoading}
                        color="primary"
                        size="small"
                        disableRipple
                    >
                        {field.display ? (
                            <VisibilityIcon />
                        ) : (
                            <VisibilityOffIcon />
                        )}
                    </IconButton>
                </Tooltip>
                <Tooltip title={translate('setting_field_tooltip')}>
                    <IconButton
                        sx={styles.otherIcon}
                        aria-label={`edit-${field.label}`}
                        disabled={isFieldsLoading}
                        color="primary"
                        size="small"
                    >
                        <SettingsIcon />
                    </IconButton>
                </Tooltip>
            </Box>
        </Box>
    );
});

// @ts-expect-error TS7006
export const buildFieldsDefinitionsArray = (fields) =>
    // @ts-expect-error TS7006
    fields.map((field) => ({
        id: field.name,
        width: field.width ? parseInt(field.width, 10) / 10 : 10,
        position: field.position,
    }));

interface DraggableItemGridProps {
    onEditField?(...args: unknown[]): unknown;
    onChangeWidth(...args: unknown[]): unknown;
    onChangePositions(...args: unknown[]): unknown;
    allowResize?: boolean;
    fields: {
        _id: string;
        name: string;
        label: string;
        width?: string;
        position?: number;
        display?: boolean;
        internalScopes?: string;
        internalName?: string;
    }[];
    loadField(): void;
    filter: string;
    isFieldsLoading?: boolean;
    subresourceId?: string;
    pageId?: string;
    selectedFields: string[];
    toggleSelectedField(...args: unknown[]): unknown;
}

const DraggableItemGrid = compose(
    connect(null, {
        loadField,
    }),
)(({
    onChangeWidth,
    onChangePositions,
    allowResize,
    fields,
    loadField,
    filter,
    isFieldsLoading,
    subresourceId,
    pageId,
    selectedFields,
    toggleSelectedField,
}: DraggableItemGridProps) => {
    const { translate } = useTranslate();
    const history = useHistory();

    const [items, setItems] = useState(buildFieldsDefinitionsArray(fields));
    const [isEditable, setIsEditable] = useState(true);

    const layout = useMemo(
        () => layoutFromItems(items),
        [JSON.stringify(items)],
    );

    const [gridLayoutRef, { width }] = useMeasure();

    useEffect(() => {
        setItems(buildFieldsDefinitionsArray(fields));
    }, [JSON.stringify(fields)]);

    useDidUpdateEffect(() => {
        onChangePositions(items);
        // @ts-expect-error TS7006
    }, [JSON.stringify(items.map((item) => item.id))]);

    const stopClickPropagation = () => {
        setIsEditable(false);
        setTimeout(() => setIsEditable(true), 200);
    };

    // @ts-expect-error TS7006
    const handleLayoutChange = (newLayout) => {
        stopClickPropagation();
        setItems(itemsFromLayout(newLayout));
    };

    // @ts-expect-error TS7006
    const handleResize = (elements, el) => {
        stopClickPropagation();
        // @ts-expect-error TS7006
        const newEl = elements.find((elem) => elem.i === el.i);
        if (newEl) {
            onChangeWidth(newEl.i, newEl.w * 10);
            setItems(itemsFromLayout(elements));
        }
    };

    // @ts-expect-error TS7006
    const handleEditField = (field) => {
        if (isEditable && !isFieldsLoading) {
            const redirectUrl = getEditFieldRedirectUrl(field.name, filter, {
                subresourceId,
                pageId: field.pageId,
            });
            history.push(redirectUrl);
        }
    };

    // @ts-expect-error TS7006
    const handleDuplicateField = async (event, field) => {
        event.stopPropagation();
        event.preventDefault();

        const res = await fieldApi.duplicateField({
            fieldId: field._id,
        });

        if (!res) {
            toast(`${translate('duplicate_field_error')}`, {
                type: 'error',
            });
        }

        loadField();
        toast(`${translate('duplicate_field_success')}`, {
            type: 'success',
        });
    };

    const handleToggleFieldVisibility = async (
        event: MouseEvent,
        field: { _id: string; display?: boolean },
    ) => {
        event.stopPropagation();
        event.preventDefault();

        const success = await fieldApi.patchFieldVisibility(
            [field._id],
            !field.display,
        );
        if (!success) {
            toast(translate('field_visibility_error'), { type: 'error' });
        }
        loadField();
    };

    return (
        <Box sx={styles.layoutContainer} ref={gridLayoutRef} role="grid">
            <GridLayout
                className="layout"
                layout={layout}
                key={JSON.stringify(items)}
                cols={10}
                rowHeight={120}
                width={pageId ? width : width - ROOT_PADDING}
                containerPadding={pageId ? [0, 0] : undefined}
                onDragStop={handleLayoutChange}
                onResizeStop={handleResize}
                isResizable={allowResize}
            >
                {fields.map((field) => (
                    <Box
                        key={field.name}
                        role="gridcell"
                        aria-label={field.label}
                        sx={{
                            ...styles.property,
                            cursor: isFieldsLoading ? 'auto' : 'pointer',
                            borderStyle: field.display ? 'solid' : 'dashed',
                            borderColor: selectedFields.includes(field.name)
                                ? 'info.main'
                                : '#ccc',
                            opacity: field.display ? 1 : 0.7,
                        }}
                        onClick={() => handleEditField(field)}
                    >
                        <FieldGridItem
                            field={field}
                            isFieldsLoading={isFieldsLoading}
                            isFieldSelected={selectedFields.includes(
                                field.name,
                            )}
                            handleToggleSelectedField={() =>
                                toggleSelectedField(field.name)
                            }
                            handleDuplicateField={(e) =>
                                handleDuplicateField(e, field)
                            }
                            handleToggleFieldVisibility={(e: MouseEvent) =>
                                handleToggleFieldVisibility(e, field)
                            }
                        />
                    </Box>
                ))}
            </GridLayout>
        </Box>
    );
});

interface FieldGridComponentProps {
    fields: {
        name: string;
        label: string;
    }[];
    filter?: string;
    changePositions(...args: unknown[]): unknown;
    saveFieldFromData(...args: unknown[]): unknown;
    isFieldsLoading?: boolean;
    subresourceId?: string;
    pageId?: string;
    selectedFields: string[];
    toggleSelectedField(...args: unknown[]): unknown;
}

const FieldGridComponent = ({
    fields,
    filter,
    changePositions,
    saveFieldFromData,
    isFieldsLoading,
    subresourceId,
    pageId,
    selectedFields,
    toggleSelectedField,
}: FieldGridComponentProps) => {
    const { translate } = useTranslate();
    const { pathname } = useLocation();

    // no loadField on mount: DisplayRoute (withInitialData) loads the
    // publication, which already returns every field
    const previousFieldsRef = useRef(fields);

    useEffect(() => {
        const previousFields = previousFieldsRef.current;

        const newFields = fields.filter(
            (field) => !previousFields.find((f) => f.name === field.name),
        );

        if (newFields.length === 1) {
            scrollToField(newFields[0].label);
        }
        previousFieldsRef.current = fields;
    }, [fields]);

    // @ts-expect-error TS7006
    const handleChangePositions = (fieldsWithPosition) => {
        changePositions({
            type: filter,
            // @ts-expect-error TS7006
            fields: fieldsWithPosition.map((field) => ({
                name: field.id,
                position: field.position,
            })),
        });
    };

    // @ts-expect-error TS7006
    const handleChangeWidth = (name, width) => {
        saveFieldFromData({
            name,
            data: { width },
            silent: true /* Doesn't trigger "success" / re-publish */,
        });
    };

    return (
        <Box
            // the grid of a page is aligned with its form
            sx={
                pageId ? { ...styles.root, padding: 0, border: 0 } : styles.root
            }
            className="field-grid"
        >
            {fields.length === 0 ? (
                <NoField
                    label={translate(
                        pathname.includes('/document/main')
                            ? 'no_field_add_resource'
                            : 'no_field_add',
                    )}
                />
            ) : (
                <DraggableItemGrid
                    key={filter}
                    fields={fields}
                    onChangeWidth={handleChangeWidth}
                    onChangePositions={handleChangePositions}
                    allowResize={true}
                    filter={filter}
                    isFieldsLoading={isFieldsLoading}
                    subresourceId={subresourceId}
                    pageId={pageId}
                    selectedFields={selectedFields}
                    toggleSelectedField={toggleSelectedField}
                />
            )}
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state, { subresourceId, pageId, filter }) => ({
    fields: fromFields.getEditingFields(state, {
        filter,
        subresourceId,
        pageId,
    }),
    isFieldsLoading: fromFields.isLoading(state),
});

export const FieldGrid = compose(
    connect(mapStateToProps, {
        changePositions,
        saveFieldFromData,
    }),
)(FieldGridComponent);
