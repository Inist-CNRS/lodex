import { Box, Paper } from '@mui/material';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React from 'react';

import FieldRepresentation from '@lodex/frontend-common/fields/FieldRepresentation';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { hasFieldMultipleValues } from '../helpers/field';
import { AnnotationProposedValue } from './AnnotationProposedValue';
import { ANNOTATION_GRID_COLUMNS, AnnotationValue } from './AnnotationValue';

interface SectionProps {
    label: string;
    children: React.ReactNode;
    translateOptions?: object;
}

function Section({ label, children, translateOptions }: SectionProps) {
    const { translate } = useTranslate();

    const translatedLabel = translate(label, translateOptions);

    return (
        <Stack
            gap={0.75}
            aria-label={translatedLabel}
            role="region"
            sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2, fontSize: 14 }}
        >
            <Typography
                variant="h2"
                id={label}
                sx={{ fontSize: 14, fontWeight: 600, color: 'text.primary' }}
            >
                {translatedLabel}
            </Typography>
            {children}
        </Stack>
    );
}

interface AnnotationItemsProps {
    annotation: {
        _id: string;
        kind: string;
        field?: {
            _id: string;
            name: string;
            multiple: boolean;
            annotationFormat?: 'text' | 'list';
            annotationFormatListKind?: 'single' | 'multiple';
            annotationFormatListOptions?: string[];
        };
        initialValue: any;
        proposedValue: any;
        comment: string;
        authorName: string;
        authorEmail?: string;
        createdAt: string;
        updatedAt: string;
    };
}

export function AnnotationItems({ annotation }: AnnotationItemsProps) {
    const { translate } = useTranslate();

    return (
        // one card, its sections separated by a line
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 2.5,
                '& > * + *': { borderTop: 1, borderColor: 'divider' },
            }}
        >
            <Section label="annotation_field_section">
                {annotation.field ? (
                    <FieldRepresentation field={annotation.field} />
                ) : (
                    translate('annotation_field_not_found')
                )}
            </Section>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(auto-fit, minmax(0, 1fr))',
                    },
                    '& > [role="region"] + [role="region"]': {
                        borderTop: { xs: 1, sm: 0 },
                        borderLeft: { xs: 0, sm: 1 },
                        borderColor: 'divider',
                    },
                    '&:empty': { display: 'none' },
                }}
            >
                {['removal', 'correction'].includes(annotation.kind) && (
                    <Section label="annotation_initial_value">
                        <Typography
                            aria-labelledby="annotation_initial_value"
                            component="pre"
                            whiteSpace="pre-wrap"
                            sx={{
                                m: 0,
                                p: 1,
                                borderRadius: 1.5,
                                fontFamily: 'inherit',
                                fontSize: 14,
                                backgroundColor: 'grey.100',
                                textDecoration: ['removal'].includes(
                                    annotation.kind,
                                )
                                    ? 'line-through'
                                    : undefined,
                            }}
                        >
                            {[null, undefined, ''].includes(
                                annotation.initialValue as string,
                            )
                                ? '""'
                                : annotation.initialValue.toString()}
                        </Typography>
                    </Section>
                )}

                {annotation.proposedValue && (
                    <Section
                        label="annotation_proposed_value"
                        translateOptions={{
                            smart_count: hasFieldMultipleValues(
                                annotation.field,
                            )
                                ? annotation.proposedValue.length
                                : 1,
                        }}
                    >
                        <AnnotationProposedValue
                            proposedValue={annotation.proposedValue}
                            // @ts-expect-error TS2322
                            field={annotation.field}
                        />
                    </Section>
                )}
            </Box>

            <Section label="annotation_comment_section">
                <Typography
                    aria-labelledby="annotation_comment_section"
                    component="pre"
                    whiteSpace="pre-wrap"
                    sx={{
                        m: 0,
                        pl: 1.5,
                        borderLeft: 3,
                        borderColor: 'primary.light',
                        fontFamily: 'inherit',
                        fontSize: 14,
                    }}
                >
                    {annotation.comment}
                </Typography>
            </Section>

            <Section label="annotation_contributor_section">
                <Stack direction="row" flexWrap="wrap" columnGap={1.5}>
                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
                        {annotation.authorName}
                    </Typography>
                    {annotation.authorEmail && (
                        <Typography sx={{ fontSize: 14 }}>
                            <Link
                                href={`mailto:${annotation.authorEmail}`}
                                color="primary.dark"
                            >
                                {annotation.authorEmail}
                            </Link>
                        </Typography>
                    )}
                </Stack>
            </Section>

            <Section label="annotation_complementary_infos_section">
                <Grid
                    container
                    rowSpacing={0.5}
                    columns={ANNOTATION_GRID_COLUMNS}
                >
                    <AnnotationValue
                        label="annotation_created_at"
                        value={new Date(
                            annotation.createdAt,
                        ).toLocaleDateString()}
                    />
                    <AnnotationValue
                        label="annotation_updated_at"
                        value={new Date(
                            annotation.updatedAt,
                        ).toLocaleDateString()}
                    />
                </Grid>
            </Section>
        </Paper>
    );
}
