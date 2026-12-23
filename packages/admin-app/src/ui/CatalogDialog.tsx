import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
    alpha,
    Box,
    ButtonBase,
    Dialog,
    IconButton,
    InputAdornment,
    Stack,
    TextField,
    Tooltip,
    Typography,
    useMediaQuery,
    type Theme,
} from '@mui/material';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { normalize } from './ColumnAutocomplete';

export type CatalogLink = { href: string; label: string; icon: ReactNode };

export type CatalogItem = {
    id: string;
    title: string;
    description?: string;
    category: string;
    icon?: ReactNode;
    // a technical detail at the bottom of the card, e.g. the URL of a service
    code?: string;
    links?: CatalogLink[];
};

export type CatalogCategory = { id: string; label: string; icon?: ReactNode };

// room for the links of an item (documentation, ISTEX TDM, swagger): small
// icon buttons of 30px and their gaps
const linksColumnWidth = (count: number) => count * 30 + (count - 1) * 2;

type CatalogCardProps = {
    item: CatalogItem;
    category?: string;
    isSelected: boolean;
    onSelect(): void;
    // as wide on every card: for the most links of the catalog
    linksWidth: number;
};

const CatalogCard = ({
    item,
    category,
    isSelected,
    onSelect,
    linksWidth,
}: CatalogCardProps) => {
    const { translate } = useTranslate();
    return (
        <Box
            role="listitem"
            sx={{
                position: 'relative',
                display: 'flex',
                gap: 1.25,
                px: 1.5,
                py: 1.25,
                border: 1,
                borderRadius: 2,
                borderColor: isSelected ? 'primary.main' : 'divider',
                backgroundColor: (theme) =>
                    isSelected
                        ? alpha(theme.palette.primary.main, 0.07)
                        : theme.palette.common.white,
                '&:hover': {
                    borderColor: isSelected ? 'primary.main' : 'text.disabled',
                    backgroundColor: isSelected
                        ? undefined
                        : 'background.default',
                },
            }}
        >
            {item.icon}
            <Stack gap={0.75} sx={{ minWidth: 0, flex: 1 }}>
                <ButtonBase
                    onClick={onSelect}
                    aria-pressed={isSelected}
                    data-value={item.id}
                    // its overlay covers the card: the full description of a
                    // clamped text shows anywhere on it
                    title={item.description}
                    sx={{
                        // not relative, so that the overlay below covers the card
                        position: 'static',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        fontWeight: 700,
                        fontSize: 16,
                        color: 'rgb(98, 99, 104)',
                        gap: 1,
                        // the whole card is clickable
                        '&::after': {
                            content: '""',
                            position: 'absolute',
                            inset: 0,
                        },
                    }}
                >
                    {/* the category beside the title */}
                    <Box
                        component="span"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 1,
                        }}
                    >
                        {item.title}
                        {category && (
                            <Box
                                component="span"
                                sx={{
                                    flex: 'none',
                                    fontSize: 14,
                                    fontWeight: 400,
                                    color: 'text.primary',
                                    px: 1.25,
                                    py: 0.25,
                                    borderRadius: 2.5,
                                    backgroundColor: 'action.hover',
                                }}
                            >
                                {category}
                            </Box>
                        )}
                    </Box>
                </ButtonBase>
                {item.description && (
                    <Typography
                        sx={{
                            fontSize: 14,
                            color: 'text.secondary',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                        }}
                    >
                        {item.description}
                    </Typography>
                )}
                {item.code && (
                    <Box
                        component="code"
                        sx={{
                            alignSelf: 'flex-start',
                            maxWidth: '100%',
                            fontFamily:
                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontSize: 13,
                            color: 'text.secondary',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {item.code}
                    </Box>
                )}
            </Stack>
            {!!item.links?.length && (
                // on one line, as high as the card: above the overlay that
                // selects it, so that the description does not show over them
                <Stack
                    direction="row"
                    alignItems="center"
                    gap={0.25}
                    sx={{
                        position: 'relative',
                        zIndex: 1,
                        flex: 'none',
                        alignSelf: 'stretch',
                        // the whole height, over the padding of the card
                        my: -1.25,
                        // as wide on every card, whatever its number of links
                        width: linksWidth,
                    }}
                >
                    {item.links.map((link) => (
                        <Tooltip key={link.href} title={link.label}>
                            <IconButton
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                size="small"
                                aria-label={link.label}
                                sx={{
                                    color: 'text.secondary',
                                    '&:hover': { color: 'primary.dark' },
                                }}
                            >
                                {link.icon}
                            </IconButton>
                        </Tooltip>
                    ))}
                </Stack>
            )}
            {isSelected && (
                // in the top right corner of the card: the links keep their
                // place, as on the other cards
                <CheckCircleIcon
                    color="primary"
                    fontSize="small"
                    titleAccess={translate('catalog_current')}
                    sx={{
                        position: 'absolute',
                        top: 10,
                        right: 12,
                        pointerEvents: 'none',
                    }}
                />
            )}
        </Box>
    );
};

type CatalogDialogProps = {
    open: boolean;
    onClose(): void;
    title: string;
    items: CatalogItem[];
    categories: CatalogCategory[];
    selectedId?: string | null;
    onSelect(id: string): void;
    // ids shown first, in a "Suggérés" category opened by default
    suggestedIds?: string[];
    // next to the title, e.g. "61 services"
    subtitle?: string;
    searchPlaceholder?: string;
    // one card per row, for long descriptions; a grid otherwise
    isList?: boolean;
};

const ALL = 'all';
const SUGGESTED = 'suggested';

// Catalog of web services, formats, routines… with categories and a search
export const CatalogDialog = ({
    open,
    onClose,
    title,
    items,
    categories,
    selectedId,
    onSelect,
    suggestedIds = [],
    subtitle,
    searchPlaceholder,
    isList = false,
}: CatalogDialogProps) => {
    const { translate } = useTranslate();
    const isPhone = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down('sm'),
    );
    const titleId = useId();
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState(
        suggestedIds.length ? SUGGESTED : ALL,
    );

    // the links column fits the item with the most links, the same for all
    const linksWidth = linksColumnWidth(
        Math.max(1, ...items.map(({ links }) => links?.length ?? 0)),
    );

    const shown = useMemo(() => {
        const normalizedQuery = normalize(query.trim());
        if (normalizedQuery) {
            // a search looks in every category
            return items.filter((item) =>
                normalize(`${item.title} ${item.description ?? ''}`).includes(
                    normalizedQuery,
                ),
            );
        }
        if (category === SUGGESTED) {
            return suggestedIds
                .map((id) => items.find((item) => item.id === id))
                .filter((item): item is CatalogItem => !!item);
        }
        return category === ALL
            ? items
            : items.filter((item) => item.category === category);
    }, [items, query, category, suggestedIds]);

    // a lone "All" tab says nothing: no side column then
    const hasCategories = categories.length > 0;
    const tabs = [
        ...(suggestedIds.length
            ? [
                  {
                      id: SUGGESTED,
                      label: translate('catalog_suggested'),
                      icon: <AutoAwesomeIcon fontSize="small" />,
                      count: suggestedIds.length,
                  },
              ]
            : []),
        { id: ALL, label: translate('all'), icon: null, count: items.length },
        ...categories.map(({ id, label, icon }) => ({
            id,
            label,
            icon,
            count: items.filter((item) => item.category === id).length,
        })),
    ];

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullScreen={isPhone}
            maxWidth="lg"
            fullWidth
            aria-labelledby={titleId}
            PaperProps={{
                sx: {
                    height: { sm: 'min(760px, calc(100vh - 64px))' },
                    maxWidth: { sm: 1040 },
                    borderRadius: { sm: 3 },
                },
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
            >
                <Stack direction="row" alignItems="baseline" gap={1}>
                    <Typography
                        id={titleId}
                        component="h2"
                        sx={{ fontSize: 18, fontWeight: 600 }}
                    >
                        {title}
                    </Typography>
                    {subtitle && (
                        <Typography
                            sx={{ fontSize: 14, color: 'text.secondary' }}
                        >
                            {subtitle}
                        </Typography>
                    )}
                </Stack>
                <Box sx={{ flex: 1 }} />
                <IconButton
                    onClick={onClose}
                    aria-label={translate('close')}
                    size="small"
                    sx={{
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <Box
                sx={{
                    display: 'grid',
                    // minmax(0, …): long URLs must not widen the dialog
                    gridTemplateColumns: {
                        xs: 'minmax(0, 1fr)',
                        sm: hasCategories
                            ? '200px minmax(0, 1fr)'
                            : 'minmax(0, 1fr)',
                    },
                    gridTemplateRows: {
                        xs: hasCategories ? 'auto 1fr' : '1fr',
                        sm: '1fr',
                    },
                    minHeight: 0,
                    flex: 1,
                }}
            >
                {hasCategories && (
                    <Box
                        component="nav"
                        aria-label={translate('catalog_categories')}
                        sx={{
                            display: 'flex',
                            flexDirection: { xs: 'row', sm: 'column' },
                            overflow: 'auto',
                            gap: 0.25,
                            p: 1,
                            borderRight: { sm: 1 },
                            borderBottom: { xs: 1, sm: 0 },
                            borderColor: 'divider',
                            backgroundColor: 'background.default',
                        }}
                    >
                        {tabs.map((tab) => {
                            const isCurrent =
                                !query.trim() && category === tab.id;
                            return (
                                <ButtonBase
                                    key={tab.id}
                                    onClick={() => {
                                        setCategory(tab.id);
                                        setQuery('');
                                    }}
                                    aria-current={isCurrent}
                                    sx={{
                                        flex: 'none',
                                        justifyContent: 'flex-start',
                                        textAlign: 'left',
                                        gap: 1,
                                        px: 1.25,
                                        py: 0.75,
                                        borderRadius: 1,
                                        fontSize: 16,
                                        color: isCurrent
                                            ? 'primary.dark'
                                            : 'text.primary',
                                        fontWeight: isCurrent ? 500 : 400,
                                        backgroundColor: (theme) =>
                                            isCurrent
                                                ? alpha(
                                                      theme.palette.primary
                                                          .main,
                                                      0.14,
                                                  )
                                                : 'transparent',
                                        '&:hover': {
                                            backgroundColor: isCurrent
                                                ? undefined
                                                : 'action.hover',
                                        },
                                    }}
                                >
                                    {tab.icon}
                                    <Box component="span" sx={{ flex: 1 }}>
                                        {tab.label}
                                    </Box>
                                    <Box
                                        component="span"
                                        sx={{
                                            fontSize: 13,
                                            color: 'text.secondary',
                                        }}
                                    >
                                        {tab.count}
                                    </Box>
                                </ButtonBase>
                            );
                        })}
                    </Box>
                )}
                <Stack gap={1.5} sx={{ p: 1.5, minHeight: 0 }}>
                    <TextField
                        size="small"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={
                            searchPlaceholder ?? translate('catalog_search')
                        }
                        inputProps={{
                            'aria-label': translate('catalog_search'),
                        }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon fontSize="small" />
                                </InputAdornment>
                            ),
                        }}
                        autoFocus
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                fontSize: 16,
                                borderRadius: 1.5,
                            },
                            '& .Mui-focused .MuiOutlinedInput-notchedOutline': {
                                borderWidth: 1,
                            },
                        }}
                    />
                    <Box
                        role="list"
                        sx={{
                            overflow: 'auto',
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: 'minmax(0, 1fr)',
                                sm: isList
                                    ? 'minmax(0, 1fr)'
                                    : 'repeat(auto-fill, minmax(230px, 1fr))',
                            },
                            alignContent: 'start',
                            gap: 1,
                        }}
                    >
                        {shown.length === 0 && (
                            <Typography
                                sx={{ color: 'text.secondary', fontSize: 16 }}
                            >
                                {translate('no_result')}
                            </Typography>
                        )}
                        {shown.map((item) => (
                            <CatalogCard
                                key={item.id}
                                item={item}
                                category={
                                    categories.find(
                                        ({ id }) => id === item.category,
                                    )?.label
                                }
                                isSelected={item.id === selectedId}
                                onSelect={() => onSelect(item.id)}
                                linksWidth={linksWidth}
                            />
                        ))}
                    </Box>
                </Stack>
            </Box>
        </Dialog>
    );
};
