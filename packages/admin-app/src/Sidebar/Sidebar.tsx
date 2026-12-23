import { useContext } from 'react';
import MenuList from '@mui/material/MenuList';
import Drawer from '@mui/material/Drawer';
import GridOnIcon from '@mui/icons-material/GridOn';
import PostAddIcon from '@mui/icons-material/PostAdd';
import MediationIcon from '@mui/icons-material/Mediation';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import HomeIcon from '@mui/icons-material/Home';
import EqualizerIcon from '@mui/icons-material/Equalizer';
import ArticleIcon from '@mui/icons-material/Article';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import { compose } from 'recompose';
import { connect } from 'react-redux';
import { fromPublication } from '../selectors';
import { SidebarContext } from './SidebarContext';
import { useRouteMatch } from 'react-router-dom';
import { SCOPE_DATASET, SCOPE_DOCUMENT, SCOPE_GRAPHIC } from '@lodex/common';
import { MenuItemLink } from './MenuItemLink';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const DRAWER_CLOSED_WIDTH = 50;
const DRAWER_OPEN_WIDTH = 205;
const ACTIVE_BORDER_WIDTH = 3;

interface SidebarProps {
    hasPublishedDataset: boolean;
}

const Sidebar = ({ hasPublishedDataset }: SidebarProps) => {
    const { translate } = useTranslate();
    const matchDisplayRoute = useRouteMatch('/display');
    const matchConfigRoute = useRouteMatch('/config');
    const matchDataRoute = useRouteMatch('/data') || matchConfigRoute;

    const { open } = useContext(SidebarContext);

    if (!matchDisplayRoute && !matchDataRoute) {
        return null;
    }

    const menuItems = [
        matchDataRoute && (
            <MenuItemLink
                to="/data/existing"
                primaryText={translate('data')}
                leftIcon={<GridOnIcon />}
                key="data-existing"
            />
        ),
        matchDataRoute && (
            <MenuItemLink
                to="/data/enrichment"
                primaryText={translate('enrichment')}
                leftIcon={<PostAddIcon />}
                key="data-enrichment"
            />
        ),
        matchDataRoute && (
            <MenuItemLink
                to="/data/precomputed"
                primaryText={translate('precomputed')}
                leftIcon={<MediationIcon />}
                key="data-precomputed"
            />
        ),
        matchDataRoute && hasPublishedDataset && (
            <MenuItemLink
                to="/data/removed"
                primaryText={translate('hidden_resources')}
                leftIcon={<VisibilityOffIcon />}
                key="data-removed"
            />
        ),
        matchDisplayRoute && (
            <MenuItemLink
                to={`/display/${SCOPE_DATASET}`}
                primaryText={translate('home')}
                leftIcon={<HomeIcon />}
                key="display-home"
            />
        ),
        matchDisplayRoute && (
            <MenuItemLink
                to={`/display/${SCOPE_DOCUMENT}/main`}
                primaryText={translate('main_resource')}
                leftIcon={<ArticleIcon />}
                key="display-main-resource"
            />
        ),
        matchDisplayRoute && (
            <MenuItemLink
                to={`/display/${SCOPE_DOCUMENT}/subresource`}
                primaryText={translate('subresources')}
                leftIcon={<DocumentScannerIcon />}
                key="display-subresources"
            />
        ),
        matchDisplayRoute && (
            <MenuItemLink
                to={`/display/${SCOPE_GRAPHIC}`}
                primaryText={translate('graph_pages')}
                leftIcon={<EqualizerIcon />}
                key="display-graph-pages"
            />
        ),
        matchDisplayRoute && (
            <MenuItemLink
                to="/display/pages"
                primaryText={translate('pages')}
                leftIcon={<AutoStoriesIcon />}
                key="display-pages"
            />
        ),

        matchDisplayRoute && (
            <MenuItemLink
                to={`/display/search`}
                primaryText={translate('search_page')}
                leftIcon={<ManageSearchIcon />}
                key="display-search-page"
            />
        ),

        matchDisplayRoute && (
            <MenuItemLink
                to="/display/ai-search"
                primaryText={translate('ai_search')}
                leftIcon={<AutoAwesomeIcon />}
                key="display-ai-search"
            />
        ),
    ].filter(Boolean);

    return (
        <>
            <Drawer
                variant="permanent"
                open={open}
                className="sidebar"
                sx={{
                    width: open ? DRAWER_OPEN_WIDTH : DRAWER_CLOSED_WIDTH,
                    zIndex: 0,
                    transition: 'width 225ms cubic-bezier(0.4, 0, 0.6, 1) 0ms',
                    '& .MuiDrawer-paper': {
                        overflowX: 'hidden',
                        paddingTop: '64px',
                        backgroundColor: 'var(--neutral-dark-very-dark)',
                        color: 'var(--contrast-main)',
                        width: open ? DRAWER_OPEN_WIDTH : DRAWER_CLOSED_WIDTH,
                        transition:
                            'width 225ms cubic-bezier(0.4, 0, 0.6, 1) 0ms',
                    },
                    '& .MuiMenuItem-root': {
                        fontSize: 'inherit',
                        borderLeft: `${ACTIVE_BORDER_WIDTH}px solid transparent`,
                        '&.active': {
                            borderLeft: `${ACTIVE_BORDER_WIDTH}px solid var(--primary-main)`,
                            backgroundColor: 'var(--neutral-dark-dark)',
                        },
                        '&:hover': {
                            transition: 'background-color ease-in-out 400ms',
                            color: 'var(--contrast-main)',
                            backgroundColor: 'var(--neutral-dark-light)',
                        },
                        '& .MuiListItemIcon-root': {
                            minWidth: DRAWER_CLOSED_WIDTH - ACTIVE_BORDER_WIDTH,
                            justifyContent: 'center',
                            color: 'var(--contrast-main)',
                        },
                    },
                }}
            >
                <MenuList>{menuItems}</MenuList>
            </Drawer>
        </>
    );
};

// @ts-expect-error TS7006
const mapStateToProps = (state) => ({
    hasPublishedDataset: fromPublication.hasPublishedDataset(state),
});

// @ts-expect-error TS2345
export default compose(connect(mapStateToProps))(Sidebar);
