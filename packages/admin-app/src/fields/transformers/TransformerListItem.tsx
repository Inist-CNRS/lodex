import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import FunctionsIcon from '@mui/icons-material/Functions';
import { Box, Typography } from '@mui/material';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useFormContext, useWatch } from 'react-hook-form';

import { getTransformerMetas } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { Transformer } from '@lodex/frontend-common/fields/types.ts';
import { ChoiceCard } from '../../ui';
import TransformerArg from './TransformerArg';

interface TransformerListItemProps {
    transformer?: Transformer;
    id: string;
    index: number;
    show: boolean;
    onRemove(): void;
    onChangeOperation(): void;
}

// An operation of the field, as the format and the routine: a card, and its
// settings under it, edited with the field
const TransformerListItem = ({
    transformer,
    id,
    index,
    show,
    onRemove,
    onChangeOperation,
}: TransformerListItemProps) => {
    const { translate } = useTranslate();
    const { setValue } = useFormContext();
    const args = useWatch({ name: `transformers.${index}.args` });
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
    } = useSortable({ id });

    if (!show) {
        return null;
    }

    const operation = transformer?.operation as string;
    const metas = getTransformerMetas(operation) as {
        docUrl?: string;
        args?: unknown[];
    };

    return (
        <Box
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
        >
            <ChoiceCard
                start={
                    <Box
                        ref={setActivatorNodeRef}
                        {...attributes}
                        {...listeners}
                        sx={{
                            display: 'flex',
                            cursor: 'grab',
                            color: 'text.disabled',
                            touchAction: 'none',
                        }}
                    >
                        <DragIndicatorIcon fontSize="small" />
                    </Box>
                }
                icon={<FunctionsIcon />}
                isEmpty={false}
                title={operation}
                description={translate(`transformer_${operation}`)}
                docUrl={metas?.docUrl}
                onBrowse={onChangeOperation}
                chooseLabel={translate('select_an_operation')}
                onRemove={onRemove}
                removeLabel={`transformer-delete-${id}`}
                browseTestId="change-operation"
            >
                {!!metas?.args?.length && (
                    <TransformerArg
                        // its inputs keep what they were given first
                        key={operation}
                        // @ts-expect-error TS2322
                        operation={operation}
                        transformerArgs={args}
                        onChange={(newArgs: unknown[]) =>
                            setValue(`transformers.${index}.args`, newArgs, {
                                shouldDirty: true,
                            })
                        }
                    />
                )}
                {/* an operation that no longer exists (an old model): what it
                    holds stays visible, to replace it */}
                {!metas?.args?.length &&
                    (args as { name: string; value?: unknown }[] | undefined)
                        ?.filter(({ value }) => value !== undefined)
                        .map(({ name, value }) => (
                            <Typography
                                key={name}
                                variant="body2"
                                sx={{ color: 'text.secondary' }}
                            >
                                {`${name}: ${value}`}
                            </Typography>
                        ))}
            </ChoiceCard>
        </Box>
    );
};

export default TransformerListItem;
