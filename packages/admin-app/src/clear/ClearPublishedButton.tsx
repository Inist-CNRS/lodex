import { useState } from 'react';
import { Button, Box } from '@mui/material';
import { connect } from 'react-redux';
import ClearAllIcon from '@mui/icons-material/ClearAll';

import ClearDialog from '../Appbar/ClearDialog';
import { fromPublication } from '../selectors';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

interface ClearPublishedButtonComponentProps {
    hasPublishedDataset: boolean;
}

export const ClearPublishedButtonComponent = ({
    hasPublishedDataset,
}: ClearPublishedButtonComponentProps) => {
    const { translate } = useTranslate();
    const [show, setShow] = useState(false);

    const handleShow = () => setShow(true);
    const handleHide = () => setShow(false);

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
            }}
            className="btn-unpublish"
        >
            <Button
                disabled={!hasPublishedDataset}
                variant="contained"
                role="button"
                aria-label="unpublish"
                sx={{
                    color: 'primary.main',
                    padding: '0 20px',
                    height: 40,
                    // away from the eye, like the other publication buttons
                    mx: 1.5,
                }}
                onClick={handleShow}
                icon={<ClearAllIcon />}
                // @ts-expect-error TS2769
                color="neutral"
            >
                {translate('clear_publish')}
            </Button>
            {show && <ClearDialog type="published" onClose={handleHide} />}
        </Box>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
});

export const ClearPublishedButton = connect(mapStateToProps)(
    ClearPublishedButtonComponent,
);
