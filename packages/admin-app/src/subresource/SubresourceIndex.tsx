import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import { Button } from '@mui/material';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { fromSubresources } from '../selectors';
import { EmptyState } from '../ui';
import { SubresourceDialog } from './SubresourceDialog';

// The subresources entry: the first subresource, or what they are for
export const SubresourceIndex = () => {
    const { translate } = useTranslate();
    const subresources = useSelector(fromSubresources.getSubresources);
    const [isDialogOpen, setDialogOpen] = useState(false);
    const [first] = [...subresources].sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    // not while creating: the new subresource shows up before its fields
    if (first && !isDialogOpen) {
        return <Redirect to={`/display/document/subresource/${first._id}`} />;
    }

    return (
        <>
            <EmptyState
                illustration={
                    <DocumentScannerIcon
                        color="primary"
                        sx={{ fontSize: 48 }}
                    />
                }
                title={translate('subresource_empty_title')}
                description={translate('subresource_empty_description')}
                action={
                    <Button
                        variant="contained"
                        onClick={() => setDialogOpen(true)}
                    >
                        {translate('new_subresource')}
                    </Button>
                }
            />
            <SubresourceDialog
                mode="create"
                open={isDialogOpen}
                onClose={() => setDialogOpen(false)}
            />
        </>
    );
};
