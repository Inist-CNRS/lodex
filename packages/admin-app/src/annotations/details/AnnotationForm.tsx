import EditNoteIcon from '@mui/icons-material/EditNote';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import TableChartIcon from '@mui/icons-material/TableChart';
import {
    Box,
    Breadcrumbs,
    Button,
    Link as MuiLink,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import { useForm, useStore } from '@tanstack/react-form';
import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { DEFAULT_TENANT, annotationUpdateSchema } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ActionDock, FormPage, FormSection, FormSections } from '../../ui';
import { getRedirectFieldHash } from '../helpers/field';
import { getResourceType } from '@lodex/frontend-common/annotations/resourceType';
import { useUpdateAnnotation } from '../hooks/useUpdateAnnotation';
import { AnnotationDeleteButton } from './AnnotationDeleteButton';
import { AnnotationHeader } from './AnnotationHeader';
import { AnnotationInputs } from './AnnotationInputs';
import { AnnotationItems } from './AnnotationItems';

interface AnnotationFormProps {
    annotation: object;
    children?: React.ReactNode;
}

export const AnnotationForm = ({ annotation }: AnnotationFormProps) => {
    const tenant = sessionStorage.getItem('lodex-tenant') || DEFAULT_TENANT;

    const { translate } = useTranslate();

    const { handleUpdateAnnotation, isSubmitting } = useUpdateAnnotation();

    const { resourceType, frontUrl, adminUrl } = useMemo(() => {
        const resourceType = getResourceType(
            // @ts-expect-error TS2339
            annotation.resourceUri,
            // @ts-expect-error TS2339
            annotation.field,
        );

        // @ts-expect-error TS2339
        const redirectFieldHash = getRedirectFieldHash(annotation.field);

        if (resourceType === 'graph') {
            return {
                resourceType,
                // @ts-expect-error TS2339
                frontUrl: annotation.resourceUri
                    ? // @ts-expect-error TS2339
                      `/instance/${tenant}${annotation.resourceUri}`
                    : // @ts-expect-error TS2339
                      `/instance/${tenant}/graph/${annotation.field.name}`,
            };
        }

        if (resourceType === 'home') {
            return {
                resourceType,
                frontUrl: `/instance/${tenant}${redirectFieldHash}`,
            };
        }

        return {
            resourceType,
            // @ts-expect-error TS2339
            frontUrl: annotation.resource
                ? // @ts-expect-error TS2339
                  `/instance/${tenant}/${annotation.resourceUri}${redirectFieldHash}`
                : null,
            // @ts-expect-error TS2339
            adminUrl: annotation.resource
                ? // @ts-expect-error TS2339
                  `/instance/${tenant}/admin#/data/existing/dataset?uri=${encodeURIComponent(annotation.resourceUri)}`
                : null,
        };
    }, [annotation]);

    const form = useForm({
        defaultValues: {
            // @ts-expect-error TS2339
            status: annotation.status ?? 'to_review',
            // @ts-expect-error TS2339
            internalComment: annotation.internalComment ?? '',
            // @ts-expect-error TS2339
            adminComment: annotation.adminComment ?? '',
            // @ts-expect-error TS2339
            administrator: annotation.administrator ?? '',
        },
        onSubmit: async ({ value }) => {
            // @ts-expect-error TS2339
            await handleUpdateAnnotation(annotation._id, value);
        },
        validators: {
            onChange: annotationUpdateSchema,
        },
    });

    const isFormModified = useStore(form.store, (state) => state.isDirty);

    return (
        <FormPage
            onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();

                form.handleSubmit();
            }}
            dock={
                <ActionDock
                    isDirty={isFormModified}
                    onCancel={() => form.reset()}
                    isSaveDisabled={isSubmitting}
                    isCancelDisabled={isSubmitting}
                    start={
                        <AnnotationDeleteButton
                            // @ts-expect-error TS2339
                            id={annotation._id}
                            isSubmitting={isSubmitting}
                        />
                    }
                    idleAction={
                        <Button
                            variant="outlined"
                            component={Link}
                            to="/annotations"
                        >
                            {translate('back')}
                        </Button>
                    }
                />
            }
        >
            <Breadcrumbs
                separator={<NavigateNextIcon fontSize="small" />}
                sx={{ mb: 1.5, fontSize: 13, color: 'text.secondary' }}
            >
                <MuiLink
                    component={Link}
                    to="/annotations"
                    underline="hover"
                    color="primary.dark"
                >
                    {translate('annotations')}
                </MuiLink>
                <Typography sx={{ fontSize: 13 }}>
                    {/* the kind, as in the Type column of the list
                     // @ts-expect-error TS2339 */}
                    {translate(annotation.kind)}
                </Typography>
            </Breadcrumbs>
            <AnnotationHeader annotation={annotation} />
            <Box
                sx={{
                    display: 'grid',
                    gap: 2,
                    alignItems: 'start',
                    gridTemplateColumns: {
                        xs: '1fr',
                        md: 'minmax(0, 1fr) 340px',
                    },
                }}
            >
                {/*
                 // @ts-expect-error TS2740 */}
                <AnnotationItems annotation={annotation} />
                <Stack gap={1.5}>
                    <Stack gap={1}>
                        <Tooltip
                            title={translate('annotation_resource_not_found')}
                            open={frontUrl ? false : undefined}
                        >
                            <span>
                                <Button
                                    variant="outlined"
                                    fullWidth
                                    // @ts-expect-error TS2769
                                    href={frontUrl}
                                    target="_blank"
                                    disabled={!frontUrl}
                                    startIcon={<OpenInNewIcon />}
                                >
                                    {translate(
                                        `annotation_see_${resourceType}`,
                                    )}
                                </Button>
                            </span>
                        </Tooltip>
                        {adminUrl && (
                            <Button
                                variant="outlined"
                                fullWidth
                                href={adminUrl}
                                target="_blank"
                                startIcon={<TableChartIcon />}
                            >
                                {translate('annotation_update_resource')}
                            </Button>
                        )}
                    </Stack>
                    <FormSections>
                        <FormSection
                            title={translate('annotation_form_title')}
                            icon={<EditNoteIcon />}
                        >
                            <AnnotationInputs form={form} />
                        </FormSection>
                    </FormSections>
                </Stack>
            </Box>
        </FormPage>
    );
};
