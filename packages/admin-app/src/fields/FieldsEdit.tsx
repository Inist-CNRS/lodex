import ArticleIcon from '@mui/icons-material/Article';
import DashboardCustomizeOutlinedIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import EqualizerIcon from '@mui/icons-material/Equalizer';
import HomeIcon from '@mui/icons-material/Home';
import { Box, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import { ImportModelButton } from './ImportModelButton';
import { useEffect, useState, type ReactNode } from 'react';
import { connect, shallowEqual, useSelector } from 'react-redux';

import { SCOPE_DATASET, SCOPE_DOCUMENT, SCOPE_GRAPHIC } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromFields } from '@lodex/frontend-common/sharedSelectors';
import { hideAddColumns } from '../parsing';
import PublicationPreview from '../preview/publication/PublicationPreview';
import type { State } from '../reducers';
import { fromParsing, fromPublicationPreview } from '../selectors';
import {
    ActionDock,
    DockPage,
    EmptyState,
    PageHeader,
    stackedFieldsSx,
} from '../ui';
import AddFromColumnDialog from './AddFromColumnDialog';
import { AddFieldButton } from './AddFieldButton';
import DatasetOverviewSelect from './DatasetOverviewSelect';
import { DeleteFieldsButton } from './DeleteFieldsButton';
import FieldAddDropdownButtonConnected from './FieldAddDropdownButton';
import { FieldGrid } from './FieldGrid';
import SubresourceOverviewSelect from './SubresourceOverviewSelect';

const PAGES = {
    [SCOPE_DATASET]: { title: 'home', icon: <HomeIcon color="primary" /> },
    [SCOPE_DOCUMENT]: {
        title: 'main_resource',
        icon: <ArticleIcon color="primary" />,
    },
    [SCOPE_GRAPHIC]: {
        title: 'graph_pages',
        icon: <EqualizerIcon color="primary" />,
    },
};

interface FieldsEditComponentProps {
    filter?: string;
    hideAddColumns(...args: unknown[]): unknown;
    showAddFromColumn: boolean;
    subresourceId?: string;
    // a subresource page: its name, column and settings button
    subresourceHeader?: {
        title: string;
        meta: ReactNode;
        settings: ReactNode;
    };
}

// The fields of a page: their grid, and the published data in the dock
const phoneHidden = { xs: 'none', sm: 'block' };
const phoneOnly = { xs: 'block', sm: 'none' };

export const FieldsEditComponent = ({
    filter,
    hideAddColumns,
    showAddFromColumn,
    subresourceId,
    subresourceHeader,
}: FieldsEditComponentProps) => {
    const { translate } = useTranslate();
    const [showAddFromColumnDialog, setAddFromColumnDialog] = useState(false);
    const [selectedFields, setSelectedFields] = useState<string[]>([]);
    const fields = useSelector(
        (state: State) =>
            fromFields.getEditingFields(state, { filter, subresourceId }),
        // a new array on every call
        shallowEqual,
    ) as { display?: boolean }[];
    const isComputing = useSelector(fromPublicationPreview.isComputing);
    const previewLineCount = useSelector(
        (state: State) =>
            fromPublicationPreview.getPublicationPreview(state).length,
    );

    useEffect(() => {
        if (showAddFromColumn) {
            setAddFromColumnDialog(true);
        }
    }, [showAddFromColumn]);

    const handleCloseAddFromColumnDialog = () => {
        hideAddColumns();
        setAddFromColumnDialog(false);
    };

    const handleToggleSelectedField = (fieldName: string) => {
        setSelectedFields((prev) =>
            prev.includes(fieldName)
                ? prev.filter((item) => item !== fieldName)
                : [...prev, fieldName],
        );
    };

    const page = subresourceId
        ? undefined
        : PAGES[filter as keyof typeof PAGES];
    const header = subresourceHeader
        ? {
              icon: <DocumentScannerIcon color="primary" />,
              title: subresourceHeader.title,
              meta: subresourceHeader.meta,
              settings: subresourceHeader.settings,
          }
        : page && {
              icon: page.icon,
              title: translate(page.title),
              meta: undefined,
              settings: undefined,
          };
    const shownCount = fields.filter((field) => field.display).length;
    const hiddenCount = fields.length - shownCount;

    const addButton =
        filter === SCOPE_DOCUMENT ? (
            <FieldAddDropdownButtonConnected subresourceId={subresourceId} />
        ) : (
            <AddFieldButton />
        );
    const actions = fields.length > 0 && (
        <>
            <DeleteFieldsButton
                // @ts-expect-error TS2322
                selectedFields={selectedFields}
                filter={filter}
                subresourceId={subresourceId}
            />
            {addButton}
        </>
    );

    const overview =
        filter === SCOPE_DATASET ? (
            <DatasetOverviewSelect />
        ) : filter === SCOPE_DOCUMENT && subresourceId ? (
            <SubresourceOverviewSelect
                // @ts-expect-error TS2322
                subresourceId={subresourceId}
            />
        ) : null;

    return (
        <DockPage
            dock={
                <ActionDock
                    // closed again on another page
                    key={`${filter}-${subresourceId}`}
                    preview={{
                        title: translate('publication_preview'),
                        summary: (
                            <Stack
                                direction="row"
                                alignItems="center"
                                gap={1}
                                sx={{ fontSize: 12, color: 'text.secondary' }}
                            >
                                <Box
                                    component="span"
                                    sx={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {translate('layout_fields_shown', {
                                        smart_count: shownCount,
                                    })}
                                    {hiddenCount > 0 &&
                                        ` · ${translate(
                                            'layout_fields_hidden',
                                            {
                                                smart_count: hiddenCount,
                                            },
                                        )}`}
                                    {previewLineCount > 0 &&
                                        ` · ${
                                            // the home fields are computed once
                                            filter === SCOPE_DATASET
                                                ? translate('preview_one_line')
                                                : translate('preview_lines', {
                                                      smart_count:
                                                          previewLineCount,
                                                  })
                                        }`}
                                </Box>
                                {isComputing && (
                                    <CircularProgress
                                        className="publication-preview-is-computing"
                                        size={14}
                                    />
                                )}
                            </Stack>
                        ),
                        content: (
                            <PublicationPreview
                                // @ts-expect-error TS2322
                                filter={filter}
                                subresourceId={subresourceId}
                            />
                        ),
                    }}
                />
            }
        >
            {header && (
                <PageHeader
                    icon={header.icon}
                    title={header.title}
                    meta={header.meta}
                    actions={
                        <>
                            {header.settings}
                            {actions}
                        </>
                    }
                />
            )}
            {fields.length > 0 && (
                <Stack
                    direction="row"
                    alignItems="center"
                    flexWrap="wrap"
                    gap={1}
                    sx={{ mt: header ? -0.5 : 0, mb: 1.5 }}
                >
                    <Typography
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.75,
                            fontSize: 12,
                            color: 'text.secondary',
                        }}
                    >
                        {/* phones move a field with its arrows (FieldGrid) */}
                        <DragIndicatorIcon
                            sx={{ fontSize: 16, display: phoneHidden }}
                        />
                        <SwapVertIcon
                            sx={{ fontSize: 16, display: phoneOnly }}
                        />
                        <Box component="span" sx={{ display: phoneHidden }}>
                            {translate('layout_hint')}
                        </Box>
                        <Box component="span" sx={{ display: phoneOnly }}>
                            {translate('layout_hint_phone')}
                        </Box>
                    </Typography>
                    {!header && (
                        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
                            {actions}
                        </Box>
                    )}
                </Stack>
            )}
            {overview && (
                <Paper
                    variant="outlined"
                    sx={{
                        mb: 2,
                        px: { xs: 1.5, sm: 2.5 },
                        py: 2,
                        borderRadius: 2.5,
                        ...stackedFieldsSx,
                    }}
                >
                    <Typography
                        component="h2"
                        sx={{ fontSize: 14, fontWeight: 600 }}
                    >
                        {translate(
                            subresourceId
                                ? 'overview_subresource_card'
                                : 'overview_dataset_card',
                        )}
                    </Typography>
                    <Typography
                        sx={{ mb: 1.5, fontSize: 12, color: 'text.secondary' }}
                    >
                        {translate(
                            subresourceId
                                ? 'overview_subresource_hint'
                                : 'overview_dataset_hint',
                        )}
                    </Typography>
                    <Box sx={{ display: 'flex', '& > *': { flex: 1 } }}>
                        {overview}
                    </Box>
                </Paper>
            )}
            {fields.length > 0 ? (
                <FieldGrid
                    filter={filter}
                    subresourceId={subresourceId}
                    selectedFields={selectedFields}
                    toggleSelectedField={handleToggleSelectedField}
                />
            ) : (
                <EmptyState
                    illustration={
                        <DashboardCustomizeOutlinedIcon
                            color="primary"
                            sx={{ fontSize: 48 }}
                        />
                    }
                    title={translate('no_field_title')}
                    description={translate('no_field_description')}
                    action={
                        <Stack
                            direction="row"
                            gap={1}
                            flexWrap="wrap"
                            justifyContent="center"
                        >
                            {addButton}
                            <ImportModelButton />
                        </Stack>
                    }
                />
            )}
            {showAddFromColumnDialog && (
                <AddFromColumnDialog onClose={handleCloseAddFromColumnDialog} />
            )}
        </DockPage>
    );
};

const mapStateToProps = (state: State) => ({
    showAddFromColumn: fromParsing.showAddFromColumn(state),
});

const mapDispatchToProps = {
    hideAddColumns,
};

export const FieldsEdit = connect(
    mapStateToProps,
    mapDispatchToProps,
)(FieldsEditComponent);
