import { Box, Checkbox, Tooltip, Typography, useTheme } from '@mui/material';

import { AnnotationDisabledIcon } from '../components/AnnotationDisabledIcon';
import { useTranslate } from '../i18n/I18NContext';
import FieldInternalIcon from './FieldInternalIcon';
import type { Field } from './types';

interface FieldRepresentationProps {
    field?: Field;
    shortMode?: boolean;
    isFieldSelected?: boolean;
    handleToggleSelectedField?(...args: unknown[]): unknown;
    showNotAnnotableIcon?: boolean;
}

function FieldRepresentation({
    field,
    shortMode = false,
    showNotAnnotableIcon = false,
    isFieldSelected,

    handleToggleSelectedField,
}: FieldRepresentationProps) {
    const { translate } = useTranslate();
    const theme = useTheme();
    if (!field) {
        return (
            <Typography
                noWrap
                marginRight={1}
                variant="body2"
                sx={{ color: 'neutralDark.light' }}
            >
                {translate('field_not_found')}
            </Typography>
        );
    }

    // @ts-expect-error TS2339
    const { internalScopes, internalName } = field;
    const hasInternal =
        !shortMode && (internalScopes?.length > 0 || !!internalName);

    // One row, the same columns in every option of a list: the code on a
    // fixed width so the labels line up, then the label, then the internal
    // name and the scope icons, on the right so the icons line up too
    return (
        <Box
            display="grid"
            gridTemplateColumns={[
                handleToggleSelectedField && 'auto',
                field.name && 'auto',
                'minmax(0, 1fr)',
                showNotAnnotableIcon && 'auto',
                hasInternal && 'auto',
            ]
                .filter(Boolean)
                .join(' ')}
            alignItems="center"
            columnGap={1}
            sx={{ flex: 1, minWidth: 0 }}
        >
            {handleToggleSelectedField && (
                <Checkbox
                    checked={isFieldSelected}
                    size="small"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleSelectedField();
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    sx={{
                        paddingX: 0,
                    }}
                    disableRipple
                    aria-label={translate('select_field')}
                />
            )}

            {field.name && (
                <Typography
                    variant="body2"
                    sx={{ color: 'info.main', minWidth: '7ch' }}
                >
                    [{field.name}]
                </Typography>
            )}

            <Typography variant="body2" noWrap sx={{ textAlign: 'left' }}>
                {field.label && (
                    <Tooltip
                        title={field.label}
                        enterDelay={300}
                        placement="top"
                        arrow
                    >
                        <span>{field.label}</span>
                    </Tooltip>
                )}
            </Typography>

            {/*
             // @ts-expect-error TS2339 */}
            {showNotAnnotableIcon && field.annotable === false && (
                <Tooltip title={translate('annotation_disabled_tooltip')}>
                    <Box
                        sx={{
                            width: 20,
                            height: 20,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <AnnotationDisabledIcon
                            fill={theme.palette.grey[500]}
                        />
                    </Box>
                </Tooltip>
            )}
            {showNotAnnotableIcon &&
                // @ts-expect-error TS2339
                field.annotable !== false && <span />}

            {hasInternal && (
                <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="flex-end"
                    gap={0.5}
                    color="text.secondary"
                    minWidth={0}
                >
                    {internalName && (
                        <Typography
                            variant="body2"
                            noWrap
                            sx={{ fontStyle: 'italic', maxWidth: '16ch' }}
                        >
                            <Tooltip
                                title={internalName}
                                enterDelay={300}
                                placement="top"
                                arrow
                            >
                                <span>{internalName}</span>
                            </Tooltip>
                        </Typography>
                    )}
                    {/*
                     // @ts-expect-error TS7006 */}
                    {internalScopes?.map((internalScope) => (
                        <FieldInternalIcon
                            key={internalScope}
                            scope={internalScope}
                            // @ts-expect-error TS2322
                            fontSize="small"
                        />
                    ))}
                </Box>
            )}
        </Box>
    );
}

export default FieldRepresentation;
