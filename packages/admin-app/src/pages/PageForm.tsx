import { useEffect } from 'react';
import {
    Alert,
    Box,
    Button,
    IconButton,
    InputAdornment,
    MenuItem,
    Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { FormProvider, useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { getSlugError, slugify, type Page } from '@lodex/common';
import { ButtonWithConfirm } from '@lodex/frontend-common/components/ButtonWithConfirm';
import { SaveButton } from '@lodex/frontend-common/components/SaveButton';
import { SwitchField } from '@lodex/frontend-common/form-fields/SwitchField';
import { TextField } from '@lodex/frontend-common/form-fields/TextField';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { getPublishedSiteUrl } from '../Appbar/GoToPublicationButton';
import type { PageData } from './usePages';

const NEW_PAGE: PageData = {
    name: '',
    slug: '',
    visible: false,
    layout: 'classic',
    searchAndFacets: false,
};

const toFormValues = ({
    name,
    slug,
    visible,
    layout = 'classic',
    searchAndFacets = false,
}: PageData): PageData => ({
    name,
    slug,
    visible,
    layout,
    searchAndFacets,
});

export type PageFormProps = {
    /** The page to edit, none to create one */
    page?: Page;
    pages: Page[];
    isSaving: boolean;
    isPublished: boolean;
    onSubmit: (page: PageData) => void;
    onDelete?: () => void;
};

export const PageForm = ({
    page,
    pages,
    isSaving,
    isPublished,
    onSubmit,
    onDelete,
}: PageFormProps) => {
    const { translate } = useTranslate();
    const formMethods = useForm<PageData>({
        mode: 'onChange',
        values: toFormValues(page ?? NEW_PAGE),
        // the page is read again after a save: a change made meanwhile stays
        resetOptions: { keepDirtyValues: true },
    });
    const { handleSubmit, watch, setValue, formState } = formMethods;
    const { isDirty, isValid, dirtyFields } = formState;
    const [name, slug] = watch(['name', 'slug']);

    // a saved slug is a public link: a renaming must not change it
    const isSlugAutomatic = !page && !dirtyFields.slug;
    useEffect(() => {
        if (isSlugAutomatic) {
            setValue('slug', slugify(name), { shouldValidate: !!name });
        }
    }, [isSlugAutomatic, name, setValue]);

    const validateSlug = (value: unknown) => {
        const isUsed = pages.some(
            (other) => other._id !== page?._id && other.slug === value,
        );
        const error =
            getSlugError(value as string) ??
            (isUsed ? 'page_slug_already_used' : undefined);
        return error && translate(error);
    };

    return (
        <FormProvider {...formMethods}>
            <Box
                component="form"
                className="page-form"
                onSubmit={handleSubmit((values) => onSubmit(values))}
                sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <IconButton
                        component={Link}
                        to="/display/pages"
                        aria-label={translate('pages')}
                        color="primary"
                        edge="start"
                    >
                        <ArrowBackIcon />
                    </IconButton>
                    <Typography
                        variant="h1"
                        fontSize={20}
                        fontWeight={700}
                        noWrap
                        sx={{ flex: 1 }}
                    >
                        {page?.name ?? translate('new_page')}
                    </Typography>
                    {page?.visible && isPublished && (
                        <Button
                            href={`${getPublishedSiteUrl()}/${page.slug}`}
                            target="_blank"
                            rel="noopener"
                            startIcon={<OpenInNewIcon />}
                        >
                            {translate('page_open')}
                        </Button>
                    )}
                    {page && onDelete && (
                        <ButtonWithConfirm
                            buttonLabel={translate('delete')}
                            buttonVariant="text"
                            dialogTitle={translate('page_delete_confirm')}
                            dialogContent={translate(
                                'page_delete_confirm_details',
                            )}
                            onConfirm={onDelete}
                        />
                    )}
                    <SaveButton
                        type="submit"
                        isFormModified={isDirty}
                        disabled={!isValid || isSaving}
                    />
                </Box>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 2,
                        padding: 2,
                        borderRadius: 1,
                        backgroundColor: 'var(--neutral-dark-very-light)',
                        '& .MuiInputBase-root': {
                            backgroundColor: 'background.paper',
                        },
                    }}
                >
                    <TextField
                        id="page-name"
                        name="name"
                        label={translate('page_name')}
                        validate={(value) =>
                            (value as string).trim()
                                ? undefined
                                : translate('page_name_required')
                        }
                        size="small"
                        autoFocus={!page}
                        fullWidth
                        required
                    />
                    <TextField
                        id="page-slug"
                        name="slug"
                        label={translate('page_slug')}
                        size="small"
                        validate={validateSlug}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    /
                                </InputAdornment>
                            ),
                        }}
                        fullWidth
                    />
                    <TextField
                        id="page-layout"
                        name="layout"
                        label={translate('page_layout')}
                        size="small"
                        select
                        fullWidth
                    >
                        {(['classic', 'summary'] as const).map((layout) => (
                            <MenuItem key={layout} value={layout}>
                                {translate(`page_layout_${layout}`)}
                            </MenuItem>
                        ))}
                    </TextField>
                    <Box sx={{ flexShrink: 0 }}>
                        <SwitchField
                            name="searchAndFacets"
                            label={translate('page_search_and_facets')}
                        />
                    </Box>
                    <SwitchField
                        name="visible"
                        label={translate('page_visible')}
                    />
                </Box>
                {page?.visible && slug !== page.slug && (
                    <Alert severity="warning">
                        {translate('page_slug_change_warning')}
                    </Alert>
                )}
            </Box>
        </FormProvider>
    );
};
