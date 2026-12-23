import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AddIcon from '@mui/icons-material/Add';
import { Box, Button, Stack, Tooltip } from '@mui/material';
import {
    GridToolbarColumnsButton,
    GridToolbarContainer,
    GridToolbarDensitySelector,
    GridToolbarFilterButton,
} from '@mui/x-data-grid';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { topBarActionsSx } from './topBarActionsSx';

type DataGridToolbarProps = {
    // route of the "Ajouter" button, none when absent
    addTo?: string;
    addTooltip?: string;
    // after the standard buttons, e.g. "Lancer Tout"
    actions?: ReactNode;
    // pushed to the right, e.g. "Supprimer le(s) ligne(s) sélectionnée(s)"
    endActions?: ReactNode;
};

// Toolbar shared by the admin data grids: columns, filters, density, add
export const DataGridToolbar = ({
    addTo,
    addTooltip,
    actions,
    endActions,
}: DataGridToolbarProps) => {
    const { translate } = useTranslate();
    return (
        <GridToolbarContainer style={{ flexWrap: 'wrap', gap: 4, padding: 6 }}>
            <Tooltip title={translate('column_tooltip')}>
                {/*
                 // @ts-expect-error TS2741 */}
                <GridToolbarColumnsButton />
            </Tooltip>
            {/*
             // @ts-expect-error TS2739 */}
            <GridToolbarFilterButton
                // with its badge, as high as the other buttons
                componentsProps={{ button: { sx: { height: 28 } } }}
            />
            <Tooltip title={translate('density_tooltip')}>
                {/*
                 // @ts-expect-error TS2741 */}
                <GridToolbarDensitySelector />
            </Tooltip>
            {actions}
            <Box sx={{ flex: 1 }} />
            <Stack
                direction="row"
                gap={1}
                alignItems="center"
                sx={topBarActionsSx}
            >
                {endActions}
                {addTo && (
                    // the main action of the list: plain and at the end, not one
                    // more small text button among the grid tools
                    <Tooltip title={addTooltip ?? ''}>
                        <Button
                            component={Link}
                            to={addTo}
                            variant="contained"
                            startIcon={<AddIcon />}
                            sx={{ my: 0.5 }}
                        >
                            {translate('add_more')}
                        </Button>
                    </Tooltip>
                )}
            </Stack>
        </GridToolbarContainer>
    );
};
