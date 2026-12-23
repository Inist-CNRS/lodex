import * as React from 'react';
import ArbitraryIcon from '@mui/icons-material/FormatQuote';
import RoutineIcon from '@mui/icons-material/AccountTree';
import FromColumnsIcon from '@mui/icons-material/ViewColumn';
import FromSubRessourceIcon from '@mui/icons-material/DocumentScanner';
import ProcessingIcon from '@mui/icons-material/Settings';
import SourceValueArbitrary from './SourceValueArbitrary';
import SourceValuePrecomputed from './SourceValuePrecomputed';
import SourceValueFromColumns from './SourceValueFromColumns';
import SourceValueFromColumnsForSubResource from './SourceValueFromColumnsForSubResource';

import {
    Box,
    Stack,
    ToggleButtonGroup,
    ToggleButton as MuiToggleButton,
    Typography,
} from '@mui/material';
import SourceValueFromSubResource from './SourceValueFromSubResource';
import SourceValueRoutine from './SourceValueRoutine';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { iconToggleGroupSx } from '../../ui';
import { useSelector } from 'react-redux';
import type {
    Transformer,
    TransformerDraft,
} from '@lodex/frontend-common/fields/types';
import type { SubResource } from '../../subresource';

const TRANSFORMERS_FORM_STATUS = new Map([
    [
        'arbitrary',
        [
            {
                operation: 'VALUE',
                args: [
                    {
                        name: 'value',
                        type: 'string',
                        value: '',
                    },
                ],
            },
        ],
    ],
    [
        'routine',
        [
            {
                operation: 'ROUTINE',
                args: [
                    {
                        name: 'value',
                        type: 'string',
                    },
                ],
            },
        ],
    ],
    [
        'precomputed',
        [
            {
                operation: 'PRECOMPUTED',
                args: [
                    {
                        name: 'precomputed',
                        type: 'string',
                    },
                    {
                        name: 'routine',
                        type: 'string',
                    },
                ],
            },
        ],
    ],
    [
        'fromColumns',
        [
            {
                operation: 'COLUMN',
                args: [
                    {
                        name: 'column',
                        type: 'column',
                    },
                ],
            },
        ],
    ],
    [
        'fromColumnsForSubRessource',
        [
            {
                operation: 'COLUMN',
                args: [
                    {
                        name: 'column',
                        type: 'column',
                    },
                ],
            },
            {
                operation: 'PARSE',
            },
            {
                operation: 'GET',
                args: [
                    {
                        name: 'path',
                        type: 'string',
                    },
                ],
            },
        ],
    ],
]);

export const GET_SOURCE_VALUE_FROM_TRANSFORMERS = (
    transformers: Transformer[] | null,
    isSubresourceField: boolean = false,
) => {
    if (!transformers || !transformers[0]?.operation) {
        return { source: null, value: null };
    }

    const transformersOperations = transformers
        .map((t) => t.operation)
        .join('|');

    if (
        transformersOperations ===
        'COLUMN|PARSE|GET|STRING|REPLACE_REGEX|MD5|REPLACE_REGEX'
    ) {
        return {
            source: 'fromSubresource',
            value: null,
        };
    }

    if (
        transformersOperations.startsWith(
            'COLUMN|PARSE|GET|STRING|REPLACE_REGEX|REPLACE_REGEX|TRIM',
        )
    ) {
        return {
            source: 'fromSubresource',
            value: transformers[2]?.args && transformers[2].args[0]?.value,
        };
    }

    const isFromColumnsForSubRessource =
        transformersOperations.startsWith('COLUMN|PARSE|GET') &&
        isSubresourceField;

    if (isFromColumnsForSubRessource) {
        return {
            source: 'fromColumnsForSubRessource',
            value: transformers[2]?.args && [transformers[2].args[0]?.value],
        };
    }

    const sourceValues = {
        VALUE: {
            source: 'arbitrary',
            value: transformers[0]?.args && transformers[0].args[0]?.value,
        },
        ROUTINE: {
            source: 'routine',
            value: transformers[0]?.args && transformers[0].args[0]?.value,
        },
        PRECOMPUTED: {
            source: 'precomputed',
            value: transformers[0]?.args && transformers[0].args[0]?.value,
            routine: transformers[0]?.args && transformers[0].args[1]?.value,
            labelColumn:
                transformers[0]?.args && transformers[0].args[2]?.value,
            valueColumn:
                transformers[0]?.args && transformers[0].args[3]?.value,
        },
        COLUMN: {
            source: 'fromColumns',
            // if value undefined, it will be set to empty array
            value:
                transformers[0]?.args && transformers[0].args[0]?.value
                    ? [transformers[0].args[0]?.value]
                    : [],
        },
        CONCAT: {
            source: 'fromColumns',
            value:
                transformers[0]?.args &&
                transformers[0]?.args.map(({ value }) => value || ''),
        },
    };

    const { operation } = transformers[0];

    return operation in sourceValues
        ? (sourceValues as any)[operation]
        : { source: null, value: null };
};

// as the other toggle buttons: the group joins them (iconToggleGroupSx)
const ToggleButton = MuiToggleButton;

export const SourceValueToggle = ({
    transformers: currentTransformers,
    updateTransformers,
    arbitraryMode,
    selectedSubresourceUri,
}: {
    transformers: Transformer[];
    updateTransformers: (transformers: Omit<Transformer, 'id'>[]) => void;
    arbitraryMode?: boolean;
    selectedSubresourceUri?: string;
}) => {
    const { translate } = useTranslate();
    const labelId = React.useId();
    const subresources = useSelector(
        (state: any) => state.subresource.subresources,
    ) as SubResource[];

    const [source, setSource] = React.useState(null);
    const [value, setValue] = React.useState(null);
    const [routine, setRoutine] = React.useState(undefined);
    const [labelColumn, setLabelColumn] = React.useState<string | null>(null);
    const [valueColumn, setValueColumn] = React.useState<string | null>(null);

    React.useEffect(() => {
        const {
            source: currentSource,
            value: currentValue,
            routine: currentRoutine,
            labelColumn: currentLabelColumn,
            valueColumn: currentValueColumn,
        } = GET_SOURCE_VALUE_FROM_TRANSFORMERS(
            currentTransformers,
            !!selectedSubresourceUri,
        );
        setSource(currentSource);
        setValue(currentValue);
        setLabelColumn(currentLabelColumn);
        setValueColumn(currentValueColumn);
        setRoutine(currentRoutine);
    }, [currentTransformers, selectedSubresourceUri]);

    const updateDefaultValueTransformers = React.useCallback(
        (
            // @ts-expect-error TS7006
            currentSource,
            // @ts-expect-error TS7006
            currentTransformers,
            // @ts-expect-error TS7006
            newTransformers,
        ) => {
            let defaultTransformersLength = 0;
            if (
                currentSource === 'routine' ||
                currentSource === 'arbitrary' ||
                currentSource === 'precomputed' ||
                currentSource === 'fromColumns'
            ) {
                defaultTransformersLength = 1;
            }
            if (currentSource === 'fromColumnsForSubRessource') {
                defaultTransformersLength = 3;
            }
            if (currentSource === 'fromSubresource') {
                defaultTransformersLength = 7;
            }
            const nonDefaultTransformers = currentTransformers.slice(
                defaultTransformersLength,
            );
            updateTransformers([...newTransformers, ...nonDefaultTransformers]);
        },
        [updateTransformers],
    );

    // @ts-expect-error TS7006
    const handleChange = (event, newSource) => {
        if (!newSource) {
            return;
        }

        if (newSource === 'fromSubresource') {
            const transformers: TransformerDraft[] = subresources
                ? [
                      {
                          operation: 'COLUMN',
                          args: [
                              {
                                  name: 'column',
                                  type: 'column',
                                  value: subresources[0].path,
                              },
                          ],
                      },
                      {
                          operation: 'PARSE',
                      },
                      {
                          operation: 'GET',
                          args: [
                              {
                                  name: 'path',
                                  type: 'string',
                                  value: subresources[0].identifier ?? '',
                              },
                          ],
                      },
                      { operation: 'STRING' },
                      {
                          operation: 'REPLACE_REGEX',
                          args: [
                              {
                                  name: 'searchValue',
                                  type: 'string',
                                  value: '^(.*)$',
                              },
                              {
                                  name: 'replaceValue',
                                  type: 'string',
                                  value: `${subresources[0]._id}/$1`,
                              },
                          ],
                      },
                      { operation: 'MD5', args: [] },
                      {
                          operation: 'REPLACE_REGEX',
                          args: [
                              {
                                  name: 'searchValue',
                                  type: 'string',
                                  value: '^(.*)$',
                              },
                              {
                                  name: 'replaceValue',
                                  type: 'string',
                                  value: `uid:/$1`,
                              },
                          ],
                      },
                  ]
                : [];

            // if the new source is fromSubresource, we can not keep other transformers
            // because we can not add other transformers to a field from a subresource without a specified column
            updateTransformers(transformers);
            return;
        }

        const transformersFromStatus = TRANSFORMERS_FORM_STATUS.get(newSource);
        updateDefaultValueTransformers(
            source,
            currentTransformers,
            transformersFromStatus,
        );
    };

    const handleDefaultValueTransformersUpdate = React.useCallback(
        (newTransformers: TransformerDraft[]) => {
            updateDefaultValueTransformers(
                source,
                currentTransformers,
                newTransformers,
            );
        },
        [currentTransformers, source, updateDefaultValueTransformers],
    );

    return (
        <Stack gap={1.5} sx={{ mt: 1 }}>
            <Typography
                id={labelId}
                // as close to its buttons as the other labels (3px), the
                // stack keeps its gap below them
                sx={{ fontSize: 14, color: 'text.secondary', mb: -1.125 }}
            >
                {translate('source_value')}
            </Typography>
            <ToggleButtonGroup
                value={source}
                exclusive
                onChange={handleChange}
                aria-labelledby={labelId}
                // as the field scopes, but on one row of equal buttons: the
                // longer labels go on two lines
                sx={{
                    ...iconToggleGroupSx,
                    flexWrap: 'nowrap',
                    // as wide as the field scopes above
                    maxWidth: 640,
                    '& .MuiToggleButton-root': {
                        ...iconToggleGroupSx['& .MuiToggleButton-root'],
                        flex: '1 1 0',
                        minWidth: 0,
                        whiteSpace: 'normal',
                    },
                }}
            >
                <ToggleButton
                    disabled={arbitraryMode}
                    value={
                        selectedSubresourceUri
                            ? 'fromColumnsForSubRessource'
                            : 'fromColumns'
                    }
                >
                    <FromColumnsIcon />
                    <span>{translate('from_columns')}</span>
                </ToggleButton>
                {/* Raw value */}
                <ToggleButton value="arbitrary">
                    <ArbitraryIcon />
                    <span>{translate('arbitrary_value')}</span>
                </ToggleButton>

                {!selectedSubresourceUri && (
                    <ToggleButton
                        value="fromSubresource"
                        // @ts-expect-error TS2365
                        disabled={!subresources.length > 0 || arbitraryMode}
                    >
                        <FromSubRessourceIcon />
                        <span>{translate('from_subresource')}</span>
                    </ToggleButton>
                )}
                <ToggleButton value="precomputed">
                    <ProcessingIcon />
                    <span>{translate('precomputed_processing')}</span>
                </ToggleButton>

                {/* Routine */}
                <ToggleButton value="routine">
                    <RoutineIcon />
                    <span>{translate('routine_value')}</span>
                </ToggleButton>
            </ToggleButtonGroup>

            {/* the settings of the source chosen, shown in with a fade and a
                slight slide: a new key replays it on each change */}
            <Box
                key={source ?? 'none'}
                sx={{
                    '@keyframes sourceSettingsIn': {
                        from: { opacity: 0, transform: 'translateY(-8px)' },
                        to: { opacity: 1, transform: 'none' },
                    },
                    animation: 'sourceSettingsIn .25s ease-out',
                    '@media (prefers-reduced-motion: reduce)': {
                        animation: 'none',
                    },
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                    '&:empty': { display: 'none' },
                }}
            >
                {source === 'arbitrary' && (
                    <SourceValueArbitrary
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        // @ts-expect-error TS2322
                        value={value}
                    />
                )}

                {source === 'routine' && (
                    <SourceValueRoutine
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        value={value}
                    />
                )}

                {source === 'precomputed' && (
                    <SourceValuePrecomputed
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        value={value}
                        routine={routine}
                        labelColumn={labelColumn}
                        valueColumn={valueColumn}
                    />
                )}

                {source === 'fromColumns' && (
                    <SourceValueFromColumns
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        value={value}
                    />
                )}

                {source === 'fromColumnsForSubRessource' && (
                    <SourceValueFromColumnsForSubResource
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        value={value}
                        selectedSubresourceUri={selectedSubresourceUri}
                    />
                )}

                {source === 'fromSubresource' && (
                    <SourceValueFromSubResource
                        updateDefaultValueTransformers={
                            handleDefaultValueTransformersUpdate
                        }
                        column={value}
                        path={currentTransformers[0]?.args?.[0]?.value}
                    />
                )}
            </Box>
        </Stack>
    );
};

export default SourceValueToggle;
