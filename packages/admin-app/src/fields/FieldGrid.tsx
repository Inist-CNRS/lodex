import {
    Box,
    Checkbox,
    IconButton,
    Stack,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import copy from 'copy-to-clipboard';
import compose from 'lodash/flowRight';
import { useEffect, useMemo, useRef, useState } from 'react';
import GridLayout from 'react-grid-layout';
// @ts-expect-error TS7016
import 'react-grid-layout/css/styles.css';
import { connect } from 'react-redux';
import { useMeasure } from 'react-use';

import {
    ArrowDownward as ArrowDownwardIcon,
    ArrowUpward as ArrowUpwardIcon,
    FileCopy as FileCopyIcon,
    VisibilityOff as VisibilityOffIcon,
} from '@mui/icons-material';

import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SubdirectoryArrowRightIcon from '@mui/icons-material/SubdirectoryArrowRight';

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

// a card is on one line when its content is at least this wide
const ONE_LINE_MIN_WIDTH = 360;
const ONE_LINE_ROW_HEIGHT = 56;
const TWO_LINES_ROW_HEIGHT = 84;
const GRID_MARGIN = 8;
// horizontal padding and border of a card
const CARD_CHROME = 22;

// one height for every row: two lines as soon as one card is too narrow
// for one
export const getRowHeight = (gridWidth: number, widths: number[]) => {
    const columnWidth = (gridWidth - GRID_MARGIN * 11) / 10;
    const isOneLine = widths.every(
        (w) =>
            columnWidth * w + GRID_MARGIN * (w - 1) - CARD_CHROME >=
            ONE_LINE_MIN_WIDTH,
    );
    return isOneLine ? ONE_LINE_ROW_HEIGHT : TWO_LINES_ROW_HEIGHT;
};

const styles = {
    // the cards on the page itself: no grey frame around them
    root: {
        mx: `-${ROOT_PADDING / 2}px`,
        overflow: 'hidden',
        display: 'flex',
        flexFlow: 'row wrap',
        // where a dragged field will go: discreet, not the red of the library
        '& .react-grid-item.react-grid-placeholder': {
            backgroundColor: 'primary.main',
            opacity: 0.15,
            borderRadius: 2,
        },
    },
    layoutContainer: {
        display: 'flex',
        flex: 1,
    },
    property: {
        display: 'flex',
        px: 1.5,
        py: 1.5,
        borderWidth: '1px',
        borderRadius: 2,
        backgroundColor: 'common.white',
        transition: 'border-color .15s, box-shadow .15s',
        // its content is on one line when the card is wide enough
        containerType: 'inline-size',
        '&:hover': {
            boxShadow: '0 2px 8px rgba(0,0,0,.08)',
        },
        // the actions show on the card pointed at, not on every card; always
        // on a touch screen, which has no pointer to hover with
        '@media (hover: hover)': {
            '& .field-actions': { opacity: 0, transition: 'opacity .15s' },
            '&:hover .field-actions, &:focus-within .field-actions': {
                opacity: 1,
            },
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
export const layoutFromItems = (items) => {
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

type GridItem = { id: string; width: number; position: number };

type LayoutItem = { i: string; x: number; y: number; w: number };

// The order after a drag, from where the field was dropped among the fields
// as shown when the drag started: in its row, before the first field whose
// middle is not on the left of its own middle. Not from the layout the grid
// ends on: there, the field dropped on pushes the one under it down, which
// then came after the dropped field, or even after the next row's first field.
export const itemsAfterDrop = (
    items: GridItem[],
    shownLayout: LayoutItem[],
    dropped: LayoutItem,
) => {
    const middle = dropped.x + dropped.w / 2;
    const others = shownLayout
        .filter(({ i }) => i !== dropped.i)
        .sort((a, b) => (a.y === b.y ? a.x - b.x : a.y - b.y));
    const index = others.findIndex(
        ({ x, y, w }) =>
            y > dropped.y || (y === dropped.y && x + w / 2 >= middle),
    );
    const ids = others.map(({ i }) => i);
    ids.splice(index === -1 ? ids.length : index, 0, dropped.i);
    return ids.map((id, i) => ({
        ...(items.find((item) => item.id === id) as GridItem),
        position: i + 1,
    }));
};

// The arrows of the phones: a field swapped with the one shown before or
// after it, positions renumbered as after a drag
export const moveItem = (items: GridItem[], id: string, step: -1 | 1) => {
    const sorted = [...items].sort((a, b) => a.position - b.position);
    const index = sorted.findIndex((item) => item.id === id);
    const target = index + step;
    if (index === -1 || target < 0 || target >= sorted.length) {
        return items;
    }
    [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
    return sorted.map((item, i) => ({ ...item, position: i + 1 }));
};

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
    // on phones, instead of the drag handle; none for the first or last field
    move?: { up?(): void; down?(): void };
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
    move,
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

    const hasInternal =
        // @ts-expect-error TS2339
        field.internalScopes?.length > 0 || field.internalName;

    return (
        // one line in a wide card, the actions below the label in a narrow one
        <Box
            sx={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 0.25,
                [`@container (min-width: ${ONE_LINE_MIN_WIDTH}px)`]: {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 1,
                },
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={0.75}
                sx={{ flex: 1, minWidth: 0 }}
            >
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
                            fontSize: 14,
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
                            flex: '0 1 auto',
                            minWidth: 24,
                            fontSize: 16,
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
                {field.display === false && (
                    <Tooltip title={translate('hidden')}>
                        <VisibilityOffIcon
                            aria-label={translate('hidden')}
                            sx={{ fontSize: 17, color: 'text.secondary' }}
                        />
                    </Tooltip>
                )}
                {completedField && (
                    <Tooltip
                        enterDelay={300}
                        placement="top"
                        title={translate('completes_field_X', {
                            field: completedField.label,
                        })}
                    >
                        <Box component="span" sx={chipSx}>
                            <SubdirectoryArrowRightIcon />
                            <Box component="span" sx={chipTextSx}>
                                {completedField.label}
                            </Box>
                        </Box>
                    </Tooltip>
                )}
                {hasInternal && (
                    <Box component="span" sx={internalSx}>
                        {/*
                         // @ts-expect-error TS2339 */}
                        {field.internalScopes?.map((internalScope) => (
                            <FieldInternalIcon
                                key={internalScope}
                                scope={internalScope}
                            />
                        ))}
                        {/*
                         // @ts-expect-error TS2339 */}
                        {field.internalName && (
                            <Box
                                component="span"
                                sx={{ ...chipTextSx, fontStyle: 'italic' }}
                            >
                                {/*
                                 // @ts-expect-error TS2339 */}
                                {field.internalName}
                            </Box>
                        )}
                    </Box>
                )}
                {/*
                 // @ts-expect-error TS2339 */}
                {field.annotable === false && (
                    <Tooltip title={translate('annotation_disabled_tooltip')}>
                        <Box
                            sx={{
                                display: 'flex',
                                flexShrink: 0,
                                width: 18,
                                height: 18,
                            }}
                        >
                            <AnnotationDisabledIcon
                                fill={theme.palette.grey[500]}
                            />
                        </Box>
                    </Tooltip>
                )}
            </Stack>

            {/* a quarter of a phone clips its last actions: a tap on the
                card opens the settings too */}
            <Stack
                direction="row"
                alignItems="center"
                gap={0.25}
                sx={{ flexShrink: 0, minWidth: 0, overflow: 'hidden' }}
            >
                <Typography
                    sx={{
                        ml: 'auto',
                        pr: 0.5,
                        fontSize: 13,
                        color: 'text.secondary',
                        whiteSpace: 'nowrap',
                        // a narrow card (a phone) keeps its actions: its
                        // size already shows its width
                        '@container (max-width: 180px)': { display: 'none' },
                    }}
                >
                    {/*
                     // @ts-expect-error TS2339 */}
                    {field.width || 100} %
                </Typography>
                {/* no settings button: a click on the card opens them */}
                <Stack
                    className="field-actions"
                    direction="row"
                    alignItems="center"
                    gap={0.25}
                >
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
                    {move ? (
                        <>
                            <IconButton
                                onClick={(event) => {
                                    // a move, not the opening of the field
                                    event.stopPropagation();
                                    move.up?.();
                                }}
                                aria-label={translate('move_field_up', {
                                    field: field.label,
                                })}
                                disabled={!move.up || isFieldsLoading}
                                size="small"
                                sx={actionSx}
                            >
                                <ArrowUpwardIcon />
                            </IconButton>
                            <IconButton
                                onClick={(event) => {
                                    event.stopPropagation();
                                    move.down?.();
                                }}
                                aria-label={translate('move_field_down', {
                                    field: field.label,
                                })}
                                disabled={!move.down || isFieldsLoading}
                                size="small"
                                sx={actionSx}
                            >
                                <ArrowDownwardIcon />
                            </IconButton>
                        </>
                    ) : (
                        // the last one: the card is dragged from its right end
                        <DragIndicatorIcon
                            fontSize="small"
                            sx={{
                                color: 'primary.dark',
                                cursor: 'grab',
                                ml: 0.25,
                            }}
                        />
                    )}
                </Stack>
            </Stack>
        </Box>
    );
});

// a detail next to the label: the field it completes, its internal use
const chipSx = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0.5,
    minWidth: 0,
    maxWidth: 200,
    flexShrink: 1,
    px: 0.75,
    py: 0.125,
    borderRadius: 1,
    backgroundColor: 'grey.100',
    color: 'text.secondary',
    fontSize: 14,
    overflow: 'hidden',
    '& .MuiSvgIcon-root': { fontSize: 15, flexShrink: 0 },
};

// the icons and the internal name of a field: plain, without a frame
const internalSx = {
    ...chipSx,
    px: 0,
    backgroundColor: 'transparent',
};

const chipTextSx = {
    minWidth: 0,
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
    // arrows instead of a drag, which fights the scroll on a touch screen
    const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));

    const [items, setItems] = useState(buildFieldsDefinitionsArray(fields));
    // the order shown, for the arrows
    const order = [...items]
        .sort((a, b) => a.position - b.position)
        .map((item) => item.id);
    const [isEditable, setIsEditable] = useState(true);

    const layout = useMemo(
        () => layoutFromItems(items),
        [JSON.stringify(items)],
    );

    const [gridLayoutRef, { width }] = useMeasure();
    const rowHeight = getRowHeight(
        width,
        // @ts-expect-error TS7006
        items.map((item) => item.width),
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

    // the fields as shown when the drag starts
    const shownLayoutRef = useRef<LayoutItem[]>([]);

    const handleDrop = (dropped: LayoutItem) => {
        stopClickPropagation();
        setItems(itemsAfterDrop(items, shownLayoutRef.current, dropped));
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
                margin={[GRID_MARGIN, GRID_MARGIN]}
                // the container is already inside the padding
                width={width}
                onDragStart={(shownLayout) => {
                    shownLayoutRef.current = shownLayout;
                }}
                onDragStop={(_layout, _oldItem, dropped) => handleDrop(dropped)}
                onResizeStop={handleResize}
                isResizable={allowResize}
                isDraggable={!isPhone}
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
                            move={
                                isPhone
                                    ? {
                                          up:
                                              order[0] === field.name
                                                  ? undefined
                                                  : () =>
                                                        setItems(
                                                            moveItem(
                                                                items,
                                                                field.name,
                                                                -1,
                                                            ),
                                                        ),
                                          down:
                                              order.at(-1) === field.name
                                                  ? undefined
                                                  : () =>
                                                        setItems(
                                                            moveItem(
                                                                items,
                                                                field.name,
                                                                1,
                                                            ),
                                                        ),
                                      }
                                    : undefined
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
                // resized cards jumped back to another width once dropped:
                // the width is set in the display settings of the field
                allowResize={false}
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
