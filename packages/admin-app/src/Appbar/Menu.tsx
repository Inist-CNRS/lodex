import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SettingsIcon from '@mui/icons-material/Settings';
import { Box, Divider, IconButton, ListSubheader } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { connect } from 'react-redux';
import { withRouter } from 'react-router';
import { compose } from 'recompose';
import { bindActionCreators } from 'redux';
import { toast } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { signOut } from '@lodex/frontend-common/user/reducer';
import ImportModelDialog from '../ImportModelDialog';
import { fromImport, fromPublication } from '../selectors';
import ClearDialog from './ClearDialog';
import { getTenantName } from './GoToPublicationButton';
import ImportHasRelaunchDialog from './ImportHasRelaunchDialog';
import { AdvancedNestedMenu } from './menu/AdvancedNestedMenu';
import { AnnotationNestedMenu } from './menu/AnnotationNestedMenu';
import { ModelNestedMenu } from './menu/ModelNestedMenu';

// Groups of the menu: flat, so that it also works on touch screens
const MenuGroupTitle = ({ children }: { children: ReactNode }) => (
    <ListSubheader
        disableSticky
        sx={{
            lineHeight: '30px',
            fontSize: 11,
            backgroundColor: 'transparent',
        }}
    >
        {children}
    </ListSubheader>
);

interface MenuComponentProps {
    hasPublishedDataset: boolean;
    onSignOut(...args: unknown[]): unknown;
    importSucceeded: boolean;
    importHasEnrichments: boolean;
    importHasPrecomputed: boolean;
    importFailed: boolean;
    importThemeNotFound: string | null;
    history: object;
}

const MenuComponent = ({
    hasPublishedDataset,

    onSignOut,

    importSucceeded,

    importHasEnrichments,

    importHasPrecomputed,

    importFailed,

    importThemeNotFound,

    history,
}: MenuComponentProps) => {
    const { translate } = useTranslate();
    const queryClient = useQueryClient();
    const [anchorEl, setAnchorEl] = useState(null);

    const [showClearDialog, setShowClearDialog] = useState(false);
    const [clearDialogType, setClearDialogType] = useState(null);
    const [showImportFieldsConfirmation, setShowImportFieldsConfirmation] =
        useState(false);
    const [showRelaunchDialog, setShowRelaunchDialog] = useState(false);
    const [dataRelaunchDialog, setDataRelaunchDialog] = useState(null);

    useEffect(() => {
        if (importFailed) {
            toast(translate('import_fields_failed'), {
                type: 'error',
            });
        } else if (importSucceeded) {
            toast(translate('model_imported_with_success'), {
                type: 'success',
            });
            // The model may carry theme + front: drop the cached config so
            // the config form reloads with the imported values
            queryClient.resetQueries({ queryKey: ['get-config-tenant'] });
        }
    }, [importSucceeded, importFailed]);

    useEffect(() => {
        if (importThemeNotFound) {
            toast(
                translate('model_import_theme_not_found', {
                    theme: importThemeNotFound,
                }),
                { type: 'warning' },
            );
        }
    }, [importThemeNotFound]);

    useEffect(() => {
        if (importHasEnrichments || importHasPrecomputed) {
            setShowRelaunchDialog(true);
            setDataRelaunchDialog({
                // @ts-expect-error TS2353
                hasEnrichments: importHasEnrichments,
                hasPrecomputed: importHasPrecomputed,
            });
        }
    }, [importHasEnrichments, importHasPrecomputed]);

    const open = !!anchorEl;

    // @ts-expect-error TS7006
    const handleOpenMenu = (event) => {
        setAnchorEl(event.currentTarget);
    };

    // @ts-expect-error TS7006
    const handleCloseMenu = useCallback((callback) => {
        setAnchorEl(null);

        if (typeof callback === 'function') {
            callback();
        }
    }, []);

    const onConfig = () => {
        // @ts-expect-error TS2339
        history.push('/config');
    };

    // @ts-expect-error TS7006
    const handleShowClearDialog = useCallback((type) => {
        setClearDialogType(type);
        setShowClearDialog(true);
    }, []);

    const showModelClearDialog = useCallback(() => {
        handleShowClearDialog('model');
    }, [handleShowClearDialog]);

    const showDatasetClearDialog = useCallback(() => {
        handleShowClearDialog('dataset');
    }, [handleShowClearDialog]);

    return (
        <>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <IconButton
                    color="inherit"
                    aria-label={translate('open_menu')}
                    onClick={handleOpenMenu}
                >
                    <MoreVertIcon />
                </IconButton>

                <Menu
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                    slotProps={{ paper: { sx: { minWidth: 250, mt: 0.5 } } }}
                    anchorEl={anchorEl}
                    open={open}
                    onClose={handleCloseMenu}
                >
                    <Box
                        sx={{
                            px: 2,
                            pb: 1,
                            fontWeight: 500,
                            color: 'text.primary',
                        }}
                    >
                        {getTenantName()}
                    </Box>

                    <Divider />

                    <MenuGroupTitle>{translate('model')}</MenuGroupTitle>
                    <ModelNestedMenu
                        // @ts-expect-error TS2322
                        onClose={handleCloseMenu}
                        showModelClearDialog={showModelClearDialog}
                    />

                    <MenuGroupTitle>{translate('annotations')}</MenuGroupTitle>
                    <AnnotationNestedMenu onClose={handleCloseMenu} />

                    <MenuGroupTitle>{translate('advanced')}</MenuGroupTitle>
                    <AdvancedNestedMenu
                        // @ts-expect-error TS2322
                        onClose={handleCloseMenu}
                        showDatasetClearDialog={showDatasetClearDialog}
                    />

                    <Divider />
                    <MenuItem
                        onClick={() => handleCloseMenu(onConfig)}
                        aria-label={translate('config_tenant')}
                    >
                        <ListItemIcon>
                            <SettingsIcon />
                        </ListItemIcon>

                        <ListItemText primary={translate('config_tenant')} />
                    </MenuItem>

                    <MenuItem
                        onClick={() => handleCloseMenu(onSignOut)}
                        aria-label={translate('sign_out')}
                        sx={{ color: 'danger.main' }}
                    >
                        <ListItemIcon sx={{ color: 'inherit' }}>
                            <ExitToAppIcon />
                        </ListItemIcon>
                        <ListItemText primary={translate('sign_out')} />
                    </MenuItem>
                </Menu>
            </Box>

            {showClearDialog && (
                <ClearDialog
                    // @ts-expect-error TS2322
                    type={clearDialogType}
                    onClose={() => setShowClearDialog(!showClearDialog)}
                />
            )}

            {!hasPublishedDataset && showImportFieldsConfirmation && (
                <ImportModelDialog
                    onClose={() => setShowImportFieldsConfirmation(false)}
                />
            )}

            {showRelaunchDialog && (
                <ImportHasRelaunchDialog
                    onClose={() => setShowRelaunchDialog(false)}
                    // @ts-expect-error TS2322
                    data={dataRelaunchDialog}
                />
            )}
        </>
    );
};

// @ts-expect-error TS7006
const mapDispatchToProps = (dispatch) =>
    bindActionCreators(
        {
            onSignOut: signOut,
        },
        dispatch,
    );
// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
    importSucceeded: fromImport.hasImportSucceeded(state),
    importHasEnrichments: fromImport.hasEnrichments(state),
    importHasPrecomputed: fromImport.hasPrecomputed(state),
    importFailed: fromImport.hasImportFailed(state),
    importThemeNotFound: fromImport.getThemeNotFound(state),
});
export default compose(
    connect(mapStateToProps, mapDispatchToProps),
    withRouter,
    // @ts-expect-error TS2345
)(MenuComponent);
