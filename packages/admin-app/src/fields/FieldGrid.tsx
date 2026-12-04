import {
    Box,
    Checkbox,
    IconButton,
    Stack,
    Tooltip,
    Typography,
    useTheme,
} from '@mui/material';
import copy from 'copy-to-clipboard';
import compose from 'lodash/flowRight';
import { useEffect, useMemo, useRef, useState } from 'react';
import GridLayout from 'react-grid-layout';
// @ts-expect-error TS7016
import 'react-grid-layout/css/styles.css';
import { connect, useSelector } from 'react-redux';
import { useMeasure } from 'react-use';

import {
    FileCopy as FileCopyIcon,
    Settings as SettingsIcon,
} from '@mui/icons-material';

import DragIndicatorIcon from '@mui/icons-material/DragIndicator';

import { useDidUpdateEffect } from '@lodex/frontend-common/utils/useDidUpdateEffect';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';

import {
    changePositions,
    loadField,
    saveFieldFromData,
} from '@lodex/frontend-common/fields/reducer';

import { useHistory } from 'react-router';
import { SCOPE_DOCUMENT, toast } from '@lodex/common';
import fieldApi from '../api/field';
import { AnnotationDisabledIcon } from '@lodex/frontend-common/components/AnnotationDisabledIcon';
import FieldInternalIcon from '@lodex/frontend-common/fields/FieldInternalIcon';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { State } from '../reducers';

const ROOT_PADDING = 16;

// a card: its first line, the action line, then one line per extra
// (caption, internal scopes or name)
const BASE_ROW_HEIGHT = 72;
const EXTRA_LINE_HEIGHT = 20;

// one height for every row: that of the tallest card
// @ts-expect-error TS7006
const getRowHeight = (fields, getCompletedField) =>
    BASE_ROW_HEIGHT +
    EXTRA_LINE_HEIGHT *
        Math.max(
            0,
            ...fields.map(
                // @ts-expect-error TS7006
                (field) =>
                    (getCompletedField(field) ? 1 : 0) +
                    (field.internalScopes?.length > 0 || field.internalName
                        ? 1
                        : 0),
            ),
        );

const styles = {
    root: {
        p: `${ROOT_PADDING / 2}px`,
        borderRadius: 2.5,
        backgroundColor: 'grey.100',
        border: 1,
        borderColor: 'divider',
        overflow: 'hidden',
        display: 'flex',
        flexFlow: 'row wrap',
    },
    layoutContainer: {
        display: 'flex',
        flex: 1,
    },
    property: {
        display: 'flex',
        px: 1.25,
        py: 1,
        borderWidth: '1px',
        borderRadius: 2,
        backgroundColor: 'common.white',
        transition: 'border-color .15s, box-shadow .15s',
        '&:hover': {
            boxShadow: '0 2px 8px rgba(0,0,0,.08)',
        },
    },
};

// @ts-expect-error TS7006
export const getEditFieldRedirectUrl = (fieldName, scope, subresourceId) => {
    if (scope === SCOPE_DOCUMENT) {
        if (subresourceId) {
            return `/display/${SCOPE_DOCUMENT}/subresource/${subresourceId}/edit/${fieldName}`;
        } else {
            return `/display/${SCOPE_DOCUMENT}/main/edit/${fieldName}`;
        }
    } else {
        return `/display/${scope}/edit/${fieldName}`;
    }
};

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
    };
    completedField?: {
        name: string;
        label: string;
    };
    isFieldsLoading?: boolean;
    isFieldSelected: boolean;
    handleToggleSelectedField(...args: unknown[]): unknown;
    handleDuplicateField(...args: unknown[]): unknown;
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
}: FieldGridItemProps) => {
    const { translate } = useTranslate();
    const theme = useTheme();

    // @ts-expect-error TS7006
    const handleCopyToClipboard = (event, text) => {
        // a copy, not the opening of the field
        event.stopPropagation();
        event.preventDefault();

        copy(text);
        toast(translate('fieldidentifier_copied_clipboard'), {
            type: 'success',
        });
    };

    return (
        <Stack gap={0.25} sx={{ flex: 1, height: '100%', minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={0.75}>
                <Checkbox
                    checked={isFieldSelected}
                    size="small"
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        handleToggleSelectedField();
                    }}
                    // not a drag of the card
                    onMouseDown={(event) => event.stopPropagation()}
                    onTouchStart={(event) => event.stopPropagation()}
                    sx={{ p: 0.25 }}
                    disableRipple
                    inputProps={{ 'aria-label': translate('select_field') }}
                />
                <Tooltip title={translate('copy_field_identifier')}>
                    <Box
                        component="span"
                        onClick={(event) =>
                            handleCopyToClipboard(event, field.name)
                        }
                        sx={{
                            flexShrink: 0,
                            fontSize: 12,
                            color: 'info.main',
                            cursor: 'copy',
                        }}
                    >
                        [{field.name}]
                    </Box>
                </Tooltip>
                <Tooltip title={field.label} enterDelay={300} placement="top">
                    <Typography
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 13,
                            color: 'text.primary',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {field.label}
                    </Typography>
                </Tooltip>
                {/*
                 // @ts-expect-error TS2339 */}
                {field.annotable === false && (
                    <Tooltip title={translate('annotation_disabled_tooltip')}>
                        <Box sx={{ display: 'flex', width: 18, height: 18 }}>
                            <AnnotationDisabledIcon
                                fill={theme.palette.grey[500]}
                            />
                        </Box>
                    </Tooltip>
                )}
            </Stack>

            {completedField && (
                <Tooltip
                    enterDelay={300}
                    placement="top"
                    title={translate('completes_field_X', {
                        field: completedField.label,
                    })}
                >
                    <Typography sx={extraLineSx}>
                        {translate('completes_field_X', {
                            field: completedField.label,
                        })}
                    </Typography>
                </Tooltip>
            )}

            {/*
             // @ts-expect-error TS2339 */}
            {(field.internalScopes?.length > 0 || field.internalName) && (
                <Stack
                    direction="row"
                    alignItems="center"
                    gap={0.5}
                    sx={{ minWidth: 0, color: 'text.secondary' }}
                >
                    {/*
                     // @ts-expect-error TS2339 */}
                    {field.internalScopes?.map((internalScope) => (
                        <FieldInternalIcon
                            key={internalScope}
                            scope={internalScope}
                            // @ts-expect-error TS2322
                            sx={{ fontSize: 16 }}
                        />
                    ))}
                    {/*
                     // @ts-expect-error TS2339 */}
                    {field.internalName && (
                        <Typography
                            sx={{ ...extraLineSx, fontStyle: 'italic' }}
                        >
                            {/*
                             // @ts-expect-error TS2339 */}
                            {field.internalName}
                        </Typography>
                    )}
                </Stack>
            )}

            <Box sx={{ flex: 1 }} />
            <Stack direction="row" alignItems="center" gap={0.25}>
                <DragIndicatorIcon
                    fontSize="small"
                    sx={{ color: 'primary.dark', cursor: 'grab', mr: 0.25 }}
                />
                <Tooltip title={translate('duplicate_field_tooltip')}>
                    <span>
                        <IconButton
                            onClick={handleDuplicateField}
                            aria-label={`duplicate-${field.label}`}
                            disabled={isFieldsLoading}
                            size="small"
                            sx={actionSx}
                        >
                            <FileCopyIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Tooltip title={translate('setting_field_tooltip')}>
                    <span>
                        <IconButton
                            aria-label={`edit-${field.label}`}
                            disabled={isFieldsLoading}
                            size="small"
                            sx={actionSx}
                        >
                            <SettingsIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Box sx={{ flex: 1 }} />
                <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                    {/*
                     // @ts-expect-error TS2339 */}
                    {field.width || 100} %
                </Typography>
            </Stack>
        </Stack>
    );
});

const extraLineSx = {
    fontSize: 12,
    color: 'text.secondary',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
};

const actionSx = {
    p: 0.5,
    color: 'primary.dark',
    '& .MuiSvgIcon-root': { fontSize: 17 },
};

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
    const rowHeight = useSelector((state: State) =>
        getRowHeight(fields, (field: { name: string }) =>
            fromFields.getCompletedField(state, field),
        ),
    );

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
    const handleEditField = (fieldName, filter, subresourceId) => {
        if (isEditable && !isFieldsLoading) {
            const redirectUrl = getEditFieldRedirectUrl(
                fieldName,
                filter,
                subresourceId,
            );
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
            return;
        }

        loadField();
        toast(`${translate('duplicate_field_success')}`, {
            type: 'success',
        });
    };

    return (
        <Box sx={styles.layoutContainer} ref={gridLayoutRef} role="grid">
            <GridLayout
                className="layout"
                layout={layout}
                key={JSON.stringify(items)}
                cols={10}
                rowHeight={rowHeight}
                margin={[8, 8]}
                // the container is already inside the padding
                width={width}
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
                            // a hidden field is dashed and faded
                            borderStyle: field.display ? 'solid' : 'dashed',
                            borderColor: selectedFields.includes(field.name)
                                ? 'info.main'
                                : 'divider',
                            opacity: field.display ? 1 : 0.7,
                        }}
                        onClick={() =>
                            handleEditField(field.name, filter, subresourceId)
                        }
                    >
                        <FieldGridItem
                            // @ts-expect-error TS2322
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
    selectedFields,
    toggleSelectedField,
}: FieldGridComponentProps) => {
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
        <Box sx={styles.root} className="field-grid">
            <DraggableItemGrid
                key={filter}
                fields={fields}
                onChangeWidth={handleChangeWidth}
                onChangePositions={handleChangePositions}
                allowResize={true}
                filter={filter}
                isFieldsLoading={isFieldsLoading}
                subresourceId={subresourceId}
                selectedFields={selectedFields}
                toggleSelectedField={toggleSelectedField}
            />
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state, { subresourceId, filter }) => ({
    fields: fromFields.getEditingFields(state, { filter, subresourceId }),
    isFieldsLoading: fromFields.isLoading(state),
});

export const FieldGrid = compose(
    connect(mapStateToProps, {
        changePositions,
        saveFieldFromData,
    }),
)(FieldGridComponent);
