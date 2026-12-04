import TuneIcon from '@mui/icons-material/Tune';
import { Box, Button } from '@mui/material';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Redirect, useParams } from 'react-router-dom';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { FieldsEdit } from '../fields/FieldsEdit';
import { fromSubresources } from '../selectors';
import { SubresourceDialog } from './SubresourceDialog';

const code = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 12,
};

// A subresource page: its name, column and settings, then its fields
export const EditSubresource = () => {
    const { translate } = useTranslate();
    const { filter, subresourceId } = useParams<{
        filter: string;
        subresourceId: string;
    }>();
    const subresources = useSelector(fromSubresources.getSubresources);
    const isLoading = useSelector(fromSubresources.isLoading);
    const [isSettingsOpen, setSettingsOpen] = useState(false);
    const subresource = subresources.find(({ _id }) => _id === subresourceId);

    if (!subresource) {
        return isLoading ? null : (
            <Redirect to="/display/document/subresource" />
        );
    }

    return (
        <>
            <FieldsEdit
                filter={filter}
                subresourceId={subresourceId}
                subresourceHeader={{
                    title: subresource.name,
                    // only what is set: older subresources may have no column
                    meta: subresource.path ? (
                        <>
                            {translate('subresource_column')}{' '}
                            <Box component="span" sx={code}>
                                {subresource.path}
                            </Box>
                            {subresource.identifier && (
                                <>
                                    {' · '}
                                    {translate('subresource_id')}{' '}
                                    <Box component="span" sx={code}>
                                        {subresource.identifier}
                                    </Box>
                                </>
                            )}
                        </>
                    ) : undefined,
                    settings: (
                        <Button
                            variant="outlined"
                            startIcon={<TuneIcon />}
                            onClick={() => setSettingsOpen(true)}
                        >
                            {translate('subresource_settings')}
                        </Button>
                    ),
                }}
            />
            <SubresourceDialog
                // a new form for each subresource and each opening
                key={`${subresource._id}-${isSettingsOpen}`}
                mode="edit"
                open={isSettingsOpen}
                onClose={() => setSettingsOpen(false)}
                subresource={subresource}
            />
        </>
    );
};
