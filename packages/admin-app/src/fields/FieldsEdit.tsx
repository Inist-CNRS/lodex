import React, { useEffect, useState } from 'react';
import { Tab, Tabs, Box, Button } from '@mui/material';
import { Deselect as DeselectIcon } from '@mui/icons-material';
import { connect } from 'react-redux';

import AddFromColumnDialog from './AddFromColumnDialog';
import PublicationPreview from '../preview/publication/PublicationPreview';
import Statistics from '../Statistics';
import { fromParsing } from '../selectors';
import { FieldGrid } from './FieldGrid';
import { hideAddColumns } from '../parsing';
import { SCOPE_DATASET, SCOPE_DOCUMENT } from '@lodex/common';
import DatasetOverviewSelect from './DatasetOverviewSelect';
import SubresourceOverviewSelect from './SubresourceOverviewSelect';
import FieldAddDropdownButtonConnected from './FieldAddDropdownButton';
import { AddFieldButton } from './AddFieldButton';
import { DeleteFieldsButton } from './DeleteFieldsButton';
import { FieldVisibilityButtons } from './FieldVisibilityButtons';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

interface FieldsEditComponentProps {
    addFieldButton?: React.ReactElement;
    defaultTab?: 'page' | 'published';
    filter?: string;
    hideAddColumns(...args: unknown[]): unknown;
    showAddFromColumn: boolean;
    subresourceId?: string;
    pageId?: string;
}

export const FieldsEditComponent = ({
    defaultTab = 'page',

    filter,

    hideAddColumns,

    showAddFromColumn,

    subresourceId,

    pageId,
}: FieldsEditComponentProps) => {
    const { translate } = useTranslate();
    const [tab, setTab] = useState(defaultTab);
    const [showAddFromColumnDialog, setAddFromColumnDialog] = useState(false);
    const [selectedFields, setSelectedFields] = useState<string[]>([]);

    // A selection belongs to the current page or subresource only.
    useEffect(() => {
        setSelectedFields([]);
    }, [filter, subresourceId, pageId]);

    useEffect(() => {
        if (showAddFromColumn) {
            setAddFromColumnDialog(true);
        }
    }, [showAddFromColumn]);

    // @ts-expect-error TS7006
    const handleChangeTab = (_, newValue) => setTab(newValue);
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

    const actions = (
        <Box
            sx={{
                display: 'flex',
                gap: 2,
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
            }}
        >
            {selectedFields.length > 0 && (
                <Button
                    variant="text"
                    color="primary"
                    startIcon={<DeselectIcon />}
                    onClick={() => setSelectedFields([])}
                >
                    {translate('deselect_all_fields')}
                </Button>
            )}
            <FieldVisibilityButtons
                selectedFields={selectedFields}
                filter={filter}
                subresourceId={subresourceId}
                pageId={pageId}
            />
            <DeleteFieldsButton
                // @ts-expect-error TS2322
                selectedFields={selectedFields}
                filter={filter}
                subresourceId={subresourceId}
                pageId={pageId}
            />

            {filter === SCOPE_DOCUMENT && (
                <FieldAddDropdownButtonConnected
                    subresourceId={subresourceId}
                />
            )}

            {filter !== SCOPE_DOCUMENT && !subresourceId && (
                <AddFieldButton filter={filter} pageId={pageId} />
            )}

            {showAddFromColumnDialog && (
                <AddFromColumnDialog onClose={handleCloseAddFromColumnDialog} />
            )}
        </Box>
    );

    return (
        <div>
            <Box
                sx={{
                    // the actions of a page share the line of the tabs
                    ...(pageId && {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }),
                    borderBottom: 1,
                    borderColor: 'divider',
                    marginBottom: pageId ? 2 : 4,
                }}
            >
                <Tabs
                    value={tab}
                    onChange={handleChangeTab}
                    indicatorColor="primary"
                    textColor="primary"
                    variant={pageId ? 'standard' : 'fullWidth'}
                    sx={{
                        '& button:hover': {
                            color: 'primary.main',
                        },
                    }}
                >
                    <Tab value="page" label="Page" />
                    <Tab
                        value="published"
                        label={translate('published_data')}
                    />
                </Tabs>
                {pageId && tab === 'page' && actions}
            </Box>

            {tab === 'page' && (
                <Box mb={2}>
                    {!pageId && (
                        <Box
                            mb={4}
                            display="flex"
                            justifyContent={
                                filter === SCOPE_DATASET ||
                                (filter === SCOPE_DOCUMENT && subresourceId)
                                    ? 'space-between'
                                    : 'flex-end'
                            }
                            alignItems="center"
                        >
                            {filter === SCOPE_DATASET && (
                                <DatasetOverviewSelect />
                            )}
                            {filter === SCOPE_DOCUMENT && subresourceId && (
                                <SubresourceOverviewSelect
                                    // @ts-expect-error TS2322
                                    subresourceId={subresourceId}
                                />
                            )}

                            {actions}
                        </Box>
                    )}
                    <FieldGrid
                        filter={filter}
                        subresourceId={subresourceId}
                        pageId={pageId}
                        selectedFields={selectedFields}
                        toggleSelectedField={handleToggleSelectedField}
                    />
                    {!pageId && (
                        <Statistics
                            filter={filter}
                            subresourceId={subresourceId}
                            pageId={pageId}
                        />
                    )}
                </Box>
            )}
            {tab === 'published' && (
                <>
                    <PublicationPreview
                        // @ts-expect-error TS2322
                        filter={filter}
                        subresourceId={subresourceId}
                        pageId={pageId}
                    />
                    <Statistics
                        filter={filter}
                        subresourceId={subresourceId}
                        pageId={pageId}
                    />
                </>
            )}
        </div>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    showAddFromColumn: fromParsing.showAddFromColumn(state),
});

const mapDispatchToProps = {
    hideAddColumns,
};

export const FieldsEdit = connect(
    mapStateToProps,
    mapDispatchToProps,
)(FieldsEditComponent);
