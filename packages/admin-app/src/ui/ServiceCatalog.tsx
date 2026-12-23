import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import ApiIcon from '@mui/icons-material/Api';
import CodeIcon from '@mui/icons-material/Code';
import DeleteIcon from '@mui/icons-material/Delete';
import HubIcon from '@mui/icons-material/Hub';
import ListAltIcon from '@mui/icons-material/ListAlt';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import {
    alpha,
    Box,
    Button,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import { useMemo, type ReactNode } from 'react';
import { useController } from 'react-hook-form';
import {
    CatalogDialog,
    type CatalogCategory,
    type CatalogItem,
} from './CatalogDialog';
import { stackedLabelOffset } from './FormSection';

// An entry of a web services catalog (src/app/custom/*/…-catalog.json)
export type Service = {
    id: string;
    url: string;
    type: string;
    code?: string;
    objectifTDM?: string;
    swagger?: string;
};

type ServiceCatalog = { items: CatalogItem[]; categories: CatalogCategory[] };

export const ServiceIcon = ({ isMuted = false }: { isMuted?: boolean }) => (
    <Box
        aria-hidden
        sx={{
            width: 34,
            height: 34,
            flex: 'none',
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color: isMuted ? 'text.secondary' : 'primary.dark',
            backgroundColor: (theme) =>
                isMuted
                    ? theme.palette.action.hover
                    : alpha(theme.palette.primary.main, 0.14),
        }}
    >
        <HubIcon fontSize="small" />
    </Box>
);

// The web services of a catalog, as catalog items whose id is their URL.
// Their texts are the keys `<translatePrefix>_<id>_title|description`
export const useServiceCatalog = (
    services: Service[],
    translatePrefix: string,
): ServiceCatalog => {
    const { translate } = useTranslate();
    return useMemo(() => {
        const items: CatalogItem[] = services.map((service) => ({
            id: service.url,
            title: translate(`${translatePrefix}_${service.id}_title`),
            description: translate(
                `${translatePrefix}_${service.id}_description`,
            ),
            category: service.type,
            code: service.url.replace(/^https?:\/\//, ''),
            links: [
                {
                    href: service.code,
                    label: translate('tooltip_documentation'),
                    icon: <CodeIcon fontSize="small" />,
                },
                {
                    href: service.objectifTDM,
                    label: translate('tooltip_objectifTDM'),
                    icon: <MenuBookIcon fontSize="small" />,
                },
                {
                    href: service.swagger,
                    label: translate('tooltip_swagger'),
                    icon: <ApiIcon fontSize="small" />,
                },
            ].filter(({ href }) => !!href) as CatalogItem['links'],
        }));
        const categories = [...new Set(services.map(({ type }) => type))]
            .map((type) => ({ id: type, label: translate(type) }))
            // "Autre" last
            .sort((a, b) =>
                a.id === 'other'
                    ? 1
                    : b.id === 'other'
                      ? -1
                      : a.label.localeCompare(b.label),
            );
        return { items, categories };
    }, [services, translatePrefix, translate]);
};

// The chosen web service, from the catalog or typed by hand. Its URL shows in
// the card; the pen turns it into the given input, shown anyway while empty
export const ServiceCard = ({
    url,
    catalog,
    onBrowse,
    urlInput,
}: {
    url?: string;
    catalog: ServiceCatalog;
    onBrowse(): void;
    // the input of the URL, e.g. a TextField of the form
    urlInput?: ReactNode;
}) => {
    const { translate } = useTranslate();
    // the URL of the form: emptied to leave the chosen service
    const { field } = useController({ name: 'webServiceUrl' });
    const { items, categories } = catalog;
    const service = url ? items.find((item) => item.id === url) : undefined;

    // no service of the catalog: the URL, to type or complete, and the catalog
    if (!service) {
        return (
            <Stack direction="row" alignItems="flex-start" gap={1}>
                <Box sx={{ flex: 1, minWidth: 0 }}>{urlInput}</Box>
                <Button
                    variant="outlined"
                    startIcon={<ListAltIcon />}
                    onClick={onBrowse}
                    // as high as the input, beside it, below its label
                    sx={{ flexShrink: 0, height: 41, mt: stackedLabelOffset }}
                >
                    {translate('choose')}
                </Button>
            </Stack>
        );
    }

    // a service of the catalog: what it is, its URL read-only
    return (
        <Box>
            {/* the label of the URL input, kept once a service is chosen */}
            <Typography
                component="span"
                sx={{
                    display: 'block',
                    mb: '5px',
                    fontSize: 14,
                    lineHeight: 1.4,
                    color: 'text.secondary',
                }}
            >
                {translate('webServiceUrl')}
            </Typography>
            <Stack
                direction="row"
                alignItems="flex-start"
                gap={1.5}
                sx={{
                    p: 1.5,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2,
                    backgroundColor: 'common.white',
                }}
            >
                <ServiceIcon isMuted={false} />
                <Stack gap={0.75} sx={{ flex: 1, minWidth: 0 }}>
                    <Stack gap={0.25}>
                        <Typography sx={{ fontWeight: 600, fontSize: 16 }}>
                            {service.title}
                        </Typography>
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
                            {service.description}
                        </Typography>
                        <Typography
                            sx={{ fontSize: 13, color: 'text.secondary' }}
                        >
                            {
                                categories.find(
                                    ({ id }) => id === service.category,
                                )?.label
                            }
                        </Typography>
                    </Stack>
                    <Box
                        component="code"
                        sx={{
                            alignSelf: 'flex-start',
                            maxWidth: '100%',
                            fontFamily:
                                'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontSize: 13,
                            px: 1,
                            py: 0.5,
                            borderRadius: 1,
                            backgroundColor: 'action.hover',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {url}
                    </Box>
                </Stack>
                <Stack direction="row" alignItems="center" gap={0.5}>
                    <Tooltip title={translate('delete')}>
                        <IconButton
                            size="small"
                            aria-label={translate('delete')}
                            onClick={() => field.onChange('')}
                        >
                            <DeleteIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Button
                        color="inherit"
                        variant="outlined"
                        size="small"
                        startIcon={<SwapHorizIcon />}
                        onClick={onBrowse}
                        sx={{ borderColor: 'divider' }}
                    >
                        {translate('change')}
                    </Button>
                </Stack>
            </Stack>
        </Box>
    );
};

// The catalog dialog, writing the chosen URL in the `webServiceUrl` field
export const ServiceCatalogDialog = ({
    isOpen,
    handleClose,
    title,
    catalog,
}: {
    isOpen: boolean;
    handleClose(): void;
    title: string;
    catalog: ServiceCatalog;
}) => {
    const { translate } = useTranslate();
    const { field } = useController({ name: 'webServiceUrl' });
    return (
        <CatalogDialog
            open={isOpen}
            onClose={handleClose}
            title={title}
            items={catalog.items}
            categories={catalog.categories}
            subtitle={translate('catalog_service_count', {
                smart_count: catalog.items.length,
            })}
            searchPlaceholder={translate('catalog_search_service')}
            isList
            selectedId={field.value}
            onSelect={(url) => {
                field.onChange(url);
                handleClose();
            }}
        />
    );
};
