import * as React from 'react';
import { alpha, styled } from '@mui/material/styles';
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
    Stack,
    ToggleButtonGroup,
    ToggleButton as MuiToggleButton,
    Typography,
} from '@mui/material';
import SourceValueFromSubResource from './SourceValueFromSubResource';
import SourceValueRoutine from './SourceValueRoutine';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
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

// A choice of the source: an icon and its label, in a wrapping grid
const ToggleButton = styled(MuiToggleButton)(({ theme }) => ({
    justifyContent: 'flex-start',
    gap: theme.spacing(1),
    padding: theme.spacing(1.25),
    textAlign: 'left',
    textTransform: 'none',
    color: theme.palette.text.primary,
    // the group joins its buttons, and hides the left border of a disabled
    // one with a rule of four classes: these stand apart
    '&&&&&': {
        margin: 0,
        border: `1px solid ${theme.palette.divider}`,
        borderRadius: 8,
    },
    '& .MuiSvgIcon-root': {
        fontSize: 18,
        color: theme.palette.text.secondary,
    },
    '&.Mui-selected, &.Mui-selected:hover': {
        color: theme.palette.primary.dark,
        backgroundColor: alpha(theme.palette.primary.main, 0.07),
        borderColor: theme.palette.primary.main,
    },
    '&.Mui-selected .MuiSvgIcon-root': {
        color: theme.palette.primary.dark,
    },
}));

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
                sx={{ fontSize: 14, color: 'text.secondary' }}
            >
                {translate('source_value')}
            </Typography>
            <ToggleButtonGroup
                value={source}
                exclusive
                onChange={handleChange}
                aria-labelledby={labelId}
                // side by side, each icon above its label on one line
                sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    '& .MuiToggleButton-root': {
                        flex: '1 1 0',
                        flexDirection: 'column',
                        gap: 0.5,
                        px: 1.5,
                        py: 1,
                        textTransform: 'none',
                        color: 'text.secondary',
                    },
                    '& .MuiToggleButton-root .MuiSvgIcon-root, & .MuiToggleButton-root svg':
                        { fontSize: 26 },
                    '& .MuiToggleButton-root .MuiTypography-root': {
                        whiteSpace: 'nowrap',
                    },
                    '& .MuiToggleButton-root.Mui-selected': {
                        color: 'primary.dark',
                        fontWeight: 600,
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
                    <Typography sx={{ fontSize: 14 }}>
                        {translate('from_columns')}
                    </Typography>
                </ToggleButton>
                {/* Raw value */}
                <ToggleButton value="arbitrary">
                    <ArbitraryIcon />
                    <Typography sx={{ fontSize: 14 }}>
                        {translate('arbitrary_value')}
                    </Typography>
                </ToggleButton>

                {!selectedSubresourceUri && (
                    <ToggleButton
                        value="fromSubresource"
                        // @ts-expect-error TS2365
                        disabled={!subresources.length > 0 || arbitraryMode}
                    >
                        <FromSubRessourceIcon />
                        <Typography sx={{ fontSize: 14 }}>
                            {translate('from_subresource')}
                        </Typography>
                    </ToggleButton>
                )}
                <ToggleButton value="precomputed">
                    <ProcessingIcon />
                    <Typography sx={{ fontSize: 14 }}>
                        {translate('precomputed_processing')}
                    </Typography>
                </ToggleButton>

                {/* Routine */}
                <ToggleButton value="routine">
                    <RoutineIcon />
                    <Typography sx={{ fontSize: 14 }}>
                        {translate('routine_value')}
                    </Typography>
                </ToggleButton>
            </ToggleButtonGroup>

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
        </Stack>
    );
};

export default SourceValueToggle;
