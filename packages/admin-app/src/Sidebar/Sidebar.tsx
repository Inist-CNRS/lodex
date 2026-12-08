import AddIcon from '@mui/icons-material/Add';
import ArticleIcon from '@mui/icons-material/Article';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import EqualizerIcon from '@mui/icons-material/Equalizer';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import HomeIcon from '@mui/icons-material/Home';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import ManageSearchIcon from '@mui/icons-material/ManageSearch';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import MemoryIcon from '@mui/icons-material/Memory';
import TableChartIcon from '@mui/icons-material/TableChart';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import {
    Box,
    Collapse,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    ListSubheader,
    Stack,
    Tooltip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
    createContext,
    Fragment,
    useContext,
    useEffect,
    useState,
    type ReactElement,
    type ReactNode,
} from 'react';
import { useSelector } from 'react-redux';
import { NavLink, useLocation, useRouteMatch } from 'react-router-dom';
import {
    SCOPE_DATASET,
    SCOPE_DOCUMENT,
    SCOPE_GRAPHIC,
    TaskStatus,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useFetchPrecomputations } from '../data/useFetchPrecomputations';
import { fromPublication, fromSubresources } from '../selectors';
import { SubresourcePanel } from '../subresource/SubresourcePanel';

export const SIDEBAR_WIDTH = 226;
export const SIDEBAR_COLLAPSED_WIDTH = 56;
const COLLAPSED_KEY = 'lodex-admin-sidebar-collapsed';

// Folded, the sidebar shows its icons only, their names in tooltips
const FoldContext = createContext({ isFolded: false, unfold: () => {} });

// the label of an icon alone, on its right. Always there, empty when unfolded:
// a wrapper coming and going would remount the item, which loses the focus
const FoldTooltip = ({
    title,
    children,
}: {
    title: string;
    children: ReactElement;
}) => {
    const { isFolded } = useContext(FoldContext);
    return (
        <Tooltip title={isFolded ? title : ''} placement="right">
            {children}
        </Tooltip>
    );
};

const foldedItemSx = { justifyContent: 'center', px: 0 };

type NavItem = {
    to: string;
    label: string;
    icon: ReactElement;
    // marks the item active, defaults to `to`
    match?: string;
};

const navItemSx = {
    borderRadius: 1.5,
    py: 0.75,
    px: 1.25,
    gap: 1,
    '&.Mui-selected': {
        color: 'primary.dark',
        fontWeight: 500,
    },
};

const navTextProps = {
    fontSize: 14,
    fontWeight: 'inherit',
    noWrap: true,
};

const NavItemLink = ({
    item,
    isActive,
    onNavigate,
    sx,
}: {
    item: Omit<NavItem, 'icon'> & { icon?: ReactElement };
    isActive: boolean;
    onNavigate?(): void;
    sx?: object;
}) => {
    const { isFolded } = useContext(FoldContext);
    return (
        <FoldTooltip title={item.label}>
            <ListItemButton
                component={NavLink}
                to={item.to}
                // NavLink would mark every link of the path active, query aside
                isActive={() => isActive}
                onClick={onNavigate}
                selected={isActive}
                aria-current={isActive ? 'page' : undefined}
                aria-label={isFolded ? item.label : undefined}
                sx={{ ...navItemSx, ...sx, ...(isFolded && foldedItemSx) }}
            >
                {item.icon && (
                    <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}>
                        {item.icon}
                    </ListItemIcon>
                )}
                {!isFolded && (
                    <ListItemText
                        primary={item.label}
                        primaryTypographyProps={navTextProps}
                    />
                )}
            </ListItemButton>
        </FoldTooltip>
    );
};

const PRECOMPUTATION_PATH = '/data/existing/precomputation';

// A sidebar entry that opens on its own entries, with their count
const NavAccordion = ({
    icon,
    label,
    count,
    isShown,
    children,
}: {
    icon: ReactElement;
    label: string;
    count: number;
    // one of its entries is the current page
    isShown: boolean;
    children: ReactNode;
}) => {
    const { isFolded, unfold } = useContext(FoldContext);
    const [isOpen, setIsOpen] = useState(isShown);
    useEffect(() => {
        if (isShown) setIsOpen(true);
    }, [isShown]);
    // folded, its entries cannot show: the icon unfolds the sidebar on them
    const isListed = isOpen && !isFolded;

    return (
        <>
            <FoldTooltip title={label}>
                <ListItemButton
                    onClick={() => {
                        if (isFolded) {
                            unfold();
                            setIsOpen(true);
                        } else {
                            setIsOpen(!isOpen);
                        }
                    }}
                    aria-expanded={isListed}
                    aria-label={isFolded ? label : undefined}
                    // closed, it is the only mark of where we are
                    selected={isShown && !isListed}
                    // tighter on the right, so that the label fits on one line
                    sx={{
                        ...navItemSx,
                        pr: 0.75,
                        ...(isFolded && foldedItemSx),
                    }}
                >
                    <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}>
                        {icon}
                    </ListItemIcon>
                    {!isFolded && (
                        <>
                            <ListItemText
                                primary={label}
                                primaryTypographyProps={navTextProps}
                            />
                            <Box
                                component="span"
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.25,
                                }}
                            >
                                <Box
                                    component="span"
                                    sx={{
                                        fontSize: 13,
                                        px: 0.625,
                                        borderRadius: 2.5,
                                        bgcolor: 'action.hover',
                                    }}
                                >
                                    {count}
                                </Box>
                                {isOpen ? (
                                    <ExpandLessIcon fontSize="small" />
                                ) : (
                                    <ExpandMoreIcon fontSize="small" />
                                )}
                            </Box>
                        </>
                    )}
                </ListItemButton>
            </FoldTooltip>
            <Collapse in={isListed} unmountOnExit>
                {/* a line from the left of the header icon ties the entries to it */}
                <Box
                    sx={{
                        ml: 1.25,
                        pl: 2.25,
                        borderLeft: 1,
                        borderColor: (theme) =>
                            alpha(theme.palette.primary.main, 0.35),
                    }}
                >
                    {children}
                </Box>
            </Collapse>
        </>
    );
};

const nestedSx = { pl: 1 };

// Results of the finished precomputations, under the dataset
const PrecomputedDataNav = ({ onNavigate }: { onNavigate?(): void }) => {
    const { translate } = useTranslate();
    const { precomputations, isPrecomputationsLoading, precomputationsError } =
        useFetchPrecomputations();
    const finished = precomputations.filter(
        ({ status }) => status === TaskStatus.FINISHED,
    );
    const isShown = !!useRouteMatch(PRECOMPUTATION_PATH);
    const { search } = useLocation();
    const shownId = isShown
        ? new URLSearchParams(search).get('precomputation')
        : null;

    return (
        <NavAccordion
            icon={<FolderOpenIcon fontSize="small" />}
            label={translate('precomputed_data')}
            count={finished.length}
            isShown={isShown}
        >
            {finished.map(({ id, name }) => (
                <NavItemLink
                    key={id}
                    item={{
                        to: `${PRECOMPUTATION_PATH}?precomputation=${id}`,
                        label: name,
                    }}
                    isActive={id === shownId}
                    onNavigate={onNavigate}
                    sx={nestedSx}
                />
            ))}
            {finished.length === 0 && (
                <Box
                    sx={{
                        py: 0.75,
                        pr: 1.25,
                        pl: 1,
                        fontSize: 13,
                        color: precomputationsError
                            ? 'error.main'
                            : 'text.secondary',
                    }}
                >
                    {translate(
                        precomputationsError
                            ? 'precomputations_load_error'
                            : isPrecomputationsLoading
                              ? 'loading'
                              : 'no_finished_precomputation',
                    )}
                </Box>
            )}
        </NavAccordion>
    );
};

const SUBRESOURCES_PATH = `/display/${SCOPE_DOCUMENT}/subresource`;

// One entry per subresource, then the action to add one
const SubresourceNav = ({ onNavigate }: { onNavigate?(): void }) => {
    const { translate } = useTranslate();
    const subresources = useSelector(fromSubresources.getSubresources);
    const [isPanelOpen, setPanelOpen] = useState(false);
    const shownId = useRouteMatch<{ subresourceId: string }>(
        `${SUBRESOURCES_PATH}/:subresourceId`,
    )?.params.subresourceId;
    const sorted = [...subresources].sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    return (
        <NavAccordion
            icon={<DocumentScannerIcon fontSize="small" />}
            label={translate('subresources')}
            count={sorted.length}
            isShown={!!useRouteMatch(SUBRESOURCES_PATH)}
        >
            {sorted.map(({ _id, name }) => (
                <NavItemLink
                    key={_id}
                    item={{ to: `${SUBRESOURCES_PATH}/${_id}`, label: name }}
                    isActive={_id === shownId}
                    onNavigate={onNavigate}
                    sx={nestedSx}
                />
            ))}
            <ListItemButton
                onClick={() => setPanelOpen(true)}
                sx={{ ...navItemSx, ...nestedSx, color: 'primary.dark' }}
            >
                <ListItemIcon sx={{ minWidth: 0, color: 'inherit' }}>
                    <AddIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText
                    primary={translate('new_subresource')}
                    primaryTypographyProps={navTextProps}
                />
            </ListItemButton>
            <SubresourcePanel
                mode="create"
                open={isPanelOpen}
                onClose={() => setPanelOpen(false)}
            />
        </NavAccordion>
    );
};

const NavGroup = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <List
        dense
        disablePadding
        subheader={
            !useContext(FoldContext).isFolded && (
                <ListSubheader
                    disableSticky
                    sx={{
                        backgroundColor: 'transparent',
                        lineHeight: '32px',
                        fontSize: 13,
                        px: 1.25,
                    }}
                >
                    {title}
                </ListSubheader>
            )
        }
    >
        {children}
    </List>
);

// The sections, then the pages of the current section
export const SidebarNavigation = ({ onNavigate }: { onNavigate?(): void }) => {
    const { translate } = useTranslate();
    const hasPublishedDataset = useSelector(
        fromPublication.hasPublishedDataset,
    );
    const isData = !!useRouteMatch('/data');
    const isDisplay = !!useRouteMatch('/display');
    const isAnnotations = !!useRouteMatch('/annotations');

    const sections = [
        {
            to: '/data/existing',
            label: translate('data'),
            icon: <TableChartIcon fontSize="small" />,
            isActive: isData,
        },
        {
            to: `/display/${SCOPE_DATASET}`,
            label: translate('page_layout'),
            icon: <DashboardIcon fontSize="small" />,
            isActive: isDisplay,
        },
        {
            to: '/annotations',
            label: translate('annotations'),
            icon: <ChatBubbleOutlineIcon fontSize="small" />,
            isActive: isAnnotations,
        },
    ];

    const dataPages: NavItem[] = [
        {
            to: '/data/existing',
            label: translate('dataset'),
            icon: <TableChartIcon fontSize="small" />,
        },
        {
            to: '/data/enrichment',
            label: translate('enrichment'),
            icon: <AutoAwesomeIcon fontSize="small" />,
        },
        {
            to: '/data/precomputed',
            label: translate('precomputed'),
            icon: <MemoryIcon fontSize="small" />,
        },
        ...(hasPublishedDataset
            ? [
                  {
                      to: '/data/removed',
                      label: translate('hidden_resources'),
                      icon: <VisibilityOffIcon fontSize="small" />,
                  },
              ]
            : []),
    ];

    const displayPages: NavItem[] = [
        {
            to: `/display/${SCOPE_DATASET}`,
            label: translate('home'),
            icon: <HomeIcon fontSize="small" />,
        },
        {
            to: `/display/${SCOPE_DOCUMENT}/main`,
            label: translate('main_resource'),
            icon: <ArticleIcon fontSize="small" />,
        },
        {
            to: SUBRESOURCES_PATH,
            label: translate('subresources'),
            icon: <DocumentScannerIcon fontSize="small" />,
        },
        {
            to: `/display/${SCOPE_GRAPHIC}`,
            label: translate('graph_pages'),
            icon: <EqualizerIcon fontSize="small" />,
        },
        {
            to: '/display/search',
            label: translate('search_page'),
            icon: <ManageSearchIcon fontSize="small" />,
        },
        {
            to: '/display/ai-search',
            label: translate('ai_search'),
            icon: <QuestionAnswerIcon fontSize="small" />,
        },
    ];

    const pages = isData ? dataPages : isDisplay ? displayPages : null;
    const currentPath = useRouteMatch(pages?.map(({ to }) => to) ?? [])?.path;
    // the precomputed results are under the dataset route
    const isPrecomputation = !!useRouteMatch(PRECOMPUTATION_PATH);

    return (
        <Box
            component="nav"
            aria-label={translate('sections')}
            className="sidebar"
        >
            <NavGroup title={translate('sections')}>
                {sections.map(({ isActive, ...item }) => (
                    <NavItemLink
                        key={item.to}
                        item={item}
                        // the pages below already mark where we are
                        isActive={isActive && !pages}
                        onNavigate={onNavigate}
                        // in green when we are in one of its pages
                        sx={
                            isActive && pages
                                ? { color: 'primary.dark', fontWeight: 500 }
                                : undefined
                        }
                    />
                ))}
            </NavGroup>
            {pages && (
                <>
                    <Divider sx={{ my: 1 }} />
                    <NavGroup
                        title={translate(isData ? 'data' : 'page_layout')}
                    >
                        {pages.map((item) => (
                            <Fragment key={item.to}>
                                {item.to === SUBRESOURCES_PATH ? (
                                    <SubresourceNav onNavigate={onNavigate} />
                                ) : (
                                    <NavItemLink
                                        item={item}
                                        isActive={
                                            item.to === currentPath &&
                                            !isPrecomputation
                                        }
                                        onNavigate={onNavigate}
                                    />
                                )}
                                {item.to === '/data/existing' && (
                                    <PrecomputedDataNav
                                        onNavigate={onNavigate}
                                    />
                                )}
                            </Fragment>
                        ))}
                    </NavGroup>
                </>
            )}
        </Box>
    );
};

const readFolded = () => {
    try {
        return localStorage.getItem(COLLAPSED_KEY) === 'true';
    } catch {
        return false;
    }
};

// Left column on desktop, sticking below the top bar; it folds to its icons
export const Sidebar = ({ top }: { top: number }) => {
    const { translate } = useTranslate();
    const [isFolded, setFolded] = useState(readFolded);
    const fold = (folded: boolean) => {
        setFolded(folded);
        try {
            localStorage.setItem(COLLAPSED_KEY, String(folded));
        } catch {
            // the choice lasts for this page only
        }
    };
    const toggleLabel = translate(isFolded ? 'expand_menu' : 'collapse_menu');

    return (
        <Box
            sx={{
                width: isFolded ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
                transition: (theme) =>
                    theme.transitions.create('width', {
                        duration: theme.transitions.duration.shorter,
                    }),
                display: 'flex',
                flexDirection: 'column',
                overflowX: 'hidden',
                flex: 'none',
                position: 'sticky',
                top,
                alignSelf: 'flex-start',
                height: `calc(100vh - ${top}px)`,
                p: 0.75,
                borderRight: 1,
                borderColor: 'divider',
                backgroundColor: 'background.default',
            }}
        >
            {/* scrolls alone: the fold button stays at the bottom */}
            <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
                <FoldContext.Provider
                    value={{ isFolded, unfold: () => fold(false) }}
                >
                    <SidebarNavigation />
                </FoldContext.Provider>
            </Box>
            <Tooltip title={toggleLabel} placement="right">
                <IconButton
                    onClick={() => fold(!isFolded)}
                    aria-label={toggleLabel}
                    size="small"
                    sx={{
                        mt: 'auto',
                        alignSelf: isFolded ? 'center' : 'flex-end',
                        color: 'text.secondary',
                    }}
                >
                    {isFolded ? (
                        <KeyboardDoubleArrowRightIcon fontSize="small" />
                    ) : (
                        <KeyboardDoubleArrowLeftIcon fontSize="small" />
                    )}
                </IconButton>
            </Tooltip>
        </Box>
    );
};

type MobileNavigationProps = {
    open: boolean;
    onClose(): void;
    header: ReactNode;
    footer: ReactNode;
};

// Drawer opened from the top bar on small screens
export const MobileNavigation = ({
    open,
    onClose,
    header,
    footer,
}: MobileNavigationProps) => {
    const { translate } = useTranslate();
    return (
        <Drawer
            open={open}
            onClose={onClose}
            PaperProps={{
                sx: { width: 280, maxWidth: '85vw', p: 0.75, gap: 0.5 },
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ pl: 1.25 }}
            >
                <Box sx={{ flex: 1, minWidth: 0 }}>{header}</Box>
                <IconButton
                    onClick={onClose}
                    aria-label={translate('close_menu')}
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <SidebarNavigation onNavigate={onClose} />
            <Stack
                gap={1}
                sx={{
                    mt: 'auto',
                    pt: 1.5,
                    px: 0.5,
                    borderTop: 1,
                    borderColor: 'divider',
                }}
            >
                {footer}
            </Stack>
        </Drawer>
    );
};
