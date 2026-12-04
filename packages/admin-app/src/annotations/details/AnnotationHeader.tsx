import { Box, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getResourceType } from '@lodex/frontend-common/annotations/resourceType';
import { AnnotationStatusChip } from '../AnnotationStatusChip';

// @ts-expect-error TS7031
const getAnnotationResourceTitle = ({ resourceUri, field }, translate) => {
    const resourceType = getResourceType(resourceUri, field);
    if (resourceType === 'graph') {
        return translate('annotation_graph_page');
    }

    if (resourceType === 'home') {
        return translate('annotation_home_page');
    }

    return resourceUri;
};

interface AnnotationHeaderProps {
    annotation?: object;
}

export function AnnotationHeader({ annotation }: AnnotationHeaderProps) {
    const { translate } = useTranslate();

    const subtitle = useMemo(() => {
        const resourceType = getResourceType(
            // @ts-expect-error TS18048
            annotation.resourceUri,
            // @ts-expect-error TS18048
            annotation.field,
        );

        if (resourceType === 'graph') {
            // @ts-expect-error TS18048
            return annotation.field.label;
        }

        if (resourceType === 'home') {
            return '';
        }

        return (
            // @ts-expect-error TS18048
            annotation.resource?.title ??
            translate('annotation_resource_not_found')
        );
    }, [translate, annotation]);

    return (
        <Stack direction="row" alignItems="flex-start" gap={1.5} sx={{ mb: 2 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                    component="h1"
                    sx={{
                        fontSize: { xs: 17, md: 20 },
                        fontWeight: 600,
                        color: 'text.primary',
                        overflowWrap: 'anywhere',
                    }}
                >
                    {/*
                     // @ts-expect-error TS18048 */}
                    {translate(`annotation_header_${annotation.kind}`)}{' '}
                    {/*
                     // @ts-expect-error TS2345 */}
                    {getAnnotationResourceTitle(annotation, translate)}
                </Typography>
                {subtitle && (
                    <Typography
                        role="heading"
                        sx={{ fontSize: 13, color: 'text.secondary' }}
                    >
                        {subtitle}
                    </Typography>
                )}
            </Box>
            {/* the saved status; the form below changes it */}
            <AnnotationStatusChip
                // @ts-expect-error TS18048
                status={annotation.status}
            />
        </Stack>
    );
}
