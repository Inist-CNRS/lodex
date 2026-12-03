import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
    Box,
    ButtonBase,
    Chip,
    Dialog,
    IconButton,
    InputAdornment,
    Link,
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
    links?: CatalogLink[];
};

export type CatalogCategory = { id: string; label: string; icon?: ReactNode };

type CatalogCardProps = {
    item: CatalogItem;
    category?: string;
    isSelected: boolean;
    onSelect(): void;
};

const CatalogCard = ({
    item,
    category,
    isSelected,
    onSelect,
}: CatalogCardProps) => {
    const { translate } = useTranslate();
    return (
        <Box
            role="listitem"
            sx={{
                position: 'relative',
                display: 'flex',
                gap: 1.25,
                p: 1.25,
                border: 1,
                borderRadius: 2,
                borderColor: isSelected ? 'primary.main' : 'divider',
                backgroundColor: isSelected ? 'action.selected' : 'transparent',
                '&:hover': { borderColor: 'text.disabled' },
            }}
        >
            {item.icon}
            <Stack gap={0.5} sx={{ minWidth: 0, flex: 1 }}>
                <ButtonBase
                    onClick={onSelect}
                    aria-pressed={isSelected}
                    sx={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        fontWeight: 500,
                        fontSize: 13,
                        gap: 0.5,
                        // the whole card is clickable
                        '&::after': {
                            content: '""',
                            position: 'absolute',
                            inset: 0,
                        },
                    }}
                >
                    {item.title}
                    {isSelected && (
                        <Chip
                            size="small"
                            color="primary"
                            label={translate('catalog_current')}
                        />
                    )}
                </ButtonBase>
                {item.description && (
                    <Typography
                        sx={{
                            fontSize: 12,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                        }}
                        title={item.description}
                    >
                        {item.description}
                    </Typography>
                )}
                <Stack direction="row" alignItems="center" gap={1}>
                    {category && (
                        <Typography
                            sx={{ fontSize: 11, color: 'text.secondary' }}
                        >
                            {category}
                        </Typography>
                    )}
                    <Box sx={{ flex: 1 }} />
                    {item.links?.map((link) => (
                        <Tooltip key={link.href} title={link.label}>
                            <Link
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={link.label}
                                sx={{
                                    position: 'relative',
                                    zIndex: 1,
                                    display: 'flex',
                                }}
                            >
                                {link.icon}
                            </Link>
                        </Tooltip>
                    ))}
                </Stack>
            </Stack>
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
            maxWidth="md"
            fullWidth
            aria-labelledby={titleId}
            PaperProps={{ sx: { height: { sm: 560 } } }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
            >
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{ fontSize: 15, fontWeight: 500, flex: 1 }}
                >
                    {title}
                </Typography>
                <IconButton
                    onClick={onClose}
                    aria-label={translate('close')}
                    size="small"
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '200px 1fr' },
                    gridTemplateRows: { xs: 'auto 1fr', sm: '1fr' },
                    minHeight: 0,
                    flex: 1,
                }}
            >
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
                    }}
                >
                    {tabs.map((tab) => {
                        const isCurrent = !query.trim() && category === tab.id;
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
                                    gap: 1,
                                    px: 1.25,
                                    py: 0.75,
                                    borderRadius: 1,
                                    fontSize: 13,
                                    color: isCurrent
                                        ? 'primary.dark'
                                        : 'text.primary',
                                    fontWeight: isCurrent ? 500 : 400,
                                    backgroundColor: isCurrent
                                        ? 'action.selected'
                                        : 'transparent',
                                }}
                            >
                                {tab.icon}
                                <Box component="span" sx={{ flex: 1 }}>
                                    {tab.label}
                                </Box>
                                <Box
                                    component="span"
                                    sx={{
                                        fontSize: 11,
                                        color: 'text.secondary',
                                    }}
                                >
                                    {tab.count}
                                </Box>
                            </ButtonBase>
                        );
                    })}
                </Box>
                <Stack gap={1.5} sx={{ p: 1.5, minHeight: 0 }}>
                    <TextField
                        size="small"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={translate('catalog_search')}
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
                    />
                    <Box
                        role="list"
                        sx={{
                            overflow: 'auto',
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                sm: 'repeat(auto-fill, minmax(230px, 1fr))',
                            },
                            alignContent: 'start',
                            gap: 1,
                        }}
                    >
                        {shown.length === 0 && (
                            <Typography
                                sx={{ color: 'text.secondary', fontSize: 13 }}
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
                            />
                        ))}
                    </Box>
                </Stack>
            </Box>
        </Dialog>
    );
};
