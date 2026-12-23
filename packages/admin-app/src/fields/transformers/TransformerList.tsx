import { useEffect, useState } from 'react';
import memoize from 'lodash/memoize';
import pure from 'recompose/pure';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import TransformerListItem from './TransformerListItem.tsx';
import OperationCatalog from './OperationCatalog.tsx';

import { Box, Button, Stack, Typography } from '@mui/material';
import {
    Delete as DeleteIcon,
    Functions as FunctionsIcon,
} from '@mui/icons-material';
import { ChoiceCard } from '../../ui';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { getTransformerMetas, hasRegistredTransformer } from '@lodex/common';
import TransformerRemoveAllDialog from './TransformerRemoveAllDialog.tsx';
import { GET_SOURCE_VALUE_FROM_TRANSFORMERS } from '../sourceValue/SourceValueToggle';
import type { UseFieldArrayReturn } from 'react-hook-form';
import type { Transformer } from '@lodex/frontend-common/fields/types.ts';

const SHOW_TRANSFORMER = memoize(
    (operation, type) =>
        !type ||
        !operation ||
        /**
         * We need to display the transformer in case it doesn't exist anymore
         * This way we can change it for legacy model imports
         */
        !hasRegistredTransformer(operation) ||
        getTransformerMetas(operation).type === type,
    (operation, type) => `${operation}_${type}`,
);

// @ts-expect-error TS7006
const getHiddenTransformers = (source) => {
    if (source === 'fromSubresource') {
        return 7;
    }
    if (source === 'fromColumnsForSubRessource') {
        return 3;
    }
    if (source === 'fromColumns' || source === 'arbitrary') {
        return 1;
    }
    if (source === 'routine') {
        return 2;
    }
    return 0;
};

export const TransformerListComponent = ({
    fields,
    append,
    update,
    move,
    remove,
    replace,
    isSubresourceField,
    type = null,
}: {
    fields: Transformer[];
    append: UseFieldArrayReturn['append'];
    update: UseFieldArrayReturn['update'];
    move: UseFieldArrayReturn['move'];
    remove: UseFieldArrayReturn['remove'];
    replace: UseFieldArrayReturn['replace'];
    isSubresourceField?: boolean;
    type?: string | null;
}) => {
    const { translate } = useTranslate();
    const [fieldsToDrag, setFieldsToDrag] = useState(
        fields.map((field) => field.id),
    );

    const { source, value } = GET_SOURCE_VALUE_FROM_TRANSFORMERS(
        fields as unknown[] as Transformer[],
        isSubresourceField,
    );

    const hideFirstTransformers = getHiddenTransformers(source);
    const visibleCount = fields.filter(
        (transformer, index) =>
            SHOW_TRANSFORMER(transformer?.operation, type) &&
            index >= hideFirstTransformers,
    ).length;

    const transformersLocked = source === 'fromSubresource' && !value;

    // the catalog adds an operation, or replaces the one at this index
    const [catalogTarget, setCatalogTarget] = useState<'new' | number | null>(
        null,
    );
    const [isRemoveAllDialogOpen, setIsRemoveAllDialogOpen] = useState(false);

    useEffect(() => {
        setFieldsToDrag(fields.map((field) => field.id));
    }, [fields]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    // @ts-expect-error TS7006
    const handleDragEnd = (event) => {
        const { active, over } = event;
        let oldItemIndex: number | undefined = undefined;
        let newItemIndex: number | undefined = undefined;
        fields.forEach((field, index) => {
            if (field.id === active.id) {
                oldItemIndex = index;
            }
            if (field.id === over.id) {
                newItemIndex = index;
            }
        });

        // the first operation is at index 0
        if (oldItemIndex === undefined || newItemIndex === undefined) {
            return;
        }

        move(oldItemIndex, newItemIndex);
        setFieldsToDrag((fieldsToDrag) => {
            return arrayMove(fieldsToDrag, oldItemIndex!, newItemIndex!);
        });
    };

    return (
        <Box>
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 0.75, minHeight: 28 }}
            >
                <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
                    {translate('transformers')}
                </Typography>
                {!transformersLocked && visibleCount > 0 && (
                    <Button
                        size="small"
                        color="error"
                        onClick={() => setIsRemoveAllDialogOpen(true)}
                        startIcon={<DeleteIcon />}
                    >
                        {translate('delete_all')}
                    </Button>
                )}
            </Stack>
            {transformersLocked ? (
                translate('transformer_no_editable_with_subresource_uid_value')
            ) : (
                <Box sx={{ display: 'grid', gap: 1 }}>
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={fieldsToDrag}
                            strategy={verticalListSortingStrategy}
                        >
                            {fieldsToDrag?.map((fieldName, index) => (
                                <TransformerListItem
                                    key={fieldName}
                                    id={fieldName}
                                    index={index}
                                    transformer={fields[index]}
                                    onRemove={() => remove(index)}
                                    onChangeOperation={() =>
                                        setCatalogTarget(index)
                                    }
                                    show={
                                        SHOW_TRANSFORMER(
                                            fields[index]?.operation,
                                            type,
                                        ) &&
                                        (!hideFirstTransformers ||
                                            index >= hideFirstTransformers)
                                    }
                                />
                            ))}
                        </SortableContext>
                    </DndContext>
                    <ChoiceCard
                        icon={<FunctionsIcon />}
                        isEmpty
                        title={translate(
                            visibleCount ? 'other_operation' : 'no_operation',
                        )}
                        description={translate('no_operation_hint')}
                        onBrowse={() => setCatalogTarget('new')}
                        chooseLabel={translate('add_transformer')}
                        // optional: the value can be used as it is
                        isChooseSecondary
                        browseTestId="add-operation"
                    />

                    {catalogTarget !== null && (
                        <OperationCatalog
                            type={type}
                            selectedId={
                                catalogTarget === 'new'
                                    ? undefined
                                    : fields[catalogTarget]?.operation
                            }
                            onClose={() => setCatalogTarget(null)}
                            onSelect={(operation) => {
                                if (catalogTarget === 'new') {
                                    append({ operation });
                                } else if (
                                    operation !==
                                    fields[catalogTarget]?.operation
                                ) {
                                    // the settings of the old one mean nothing here
                                    update(catalogTarget, { operation });
                                }
                                setCatalogTarget(null);
                            }}
                        />
                    )}
                    {isRemoveAllDialogOpen && (
                        <TransformerRemoveAllDialog
                            isOpen={isRemoveAllDialogOpen}
                            handleClose={() => setIsRemoveAllDialogOpen(false)}
                            removeAll={() =>
                                replace(
                                    fields.toSpliced(
                                        hideFirstTransformers,
                                        fields.length - hideFirstTransformers,
                                    ),
                                )
                            }
                        />
                    )}
                </Box>
            )}
        </Box>
    );
};

export default pure(TransformerListComponent);
