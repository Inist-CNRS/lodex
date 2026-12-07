import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import ApiIcon from '@mui/icons-material/Api';
import CodeIcon from '@mui/icons-material/Code';
import HubIcon from '@mui/icons-material/Hub';
import ListAltIcon from '@mui/icons-material/ListAlt';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { alpha, Box, Button, Stack, Typography } from '@mui/material';
import { useMemo } from 'react';
import { useController } from 'react-hook-form';
import {
    CatalogDialog,
    type CatalogCategory,
    type CatalogItem,
} from './CatalogDialog';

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

// The chosen web service, from the catalog or typed by hand
export const ServiceCard = ({
    url,
    catalog,
    onBrowse,
}: {
    url?: string;
    catalog: ServiceCatalog;
    onBrowse(): void;
}) => {
    const { translate } = useTranslate();
    const { items, categories } = catalog;
    const service = url ? items.find((item) => item.id === url) : undefined;
    const [title, description] = service
        ? [service.title, service.description]
        : url
          ? [
                translate('service_off_catalog'),
                translate('service_off_catalog_hint'),
            ]
          : [
                translate('no_service_chosen'),
                translate('no_service_chosen_hint'),
            ];
    return (
        <Stack
            direction="row"
            alignItems="center"
            flexWrap="wrap"
            gap={1.5}
            sx={{
                p: 1.25,
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                backgroundColor: 'common.white',
            }}
        >
            <ServiceIcon isMuted={!service} />
            <Stack gap={0.25} sx={{ flex: '1 1 200px', minWidth: 0 }}>
                <Typography sx={{ fontWeight: 500, fontSize: 13 }}>
                    {title}
                </Typography>
                <Typography
                    sx={{
                        fontSize: 12,
                        color: 'text.secondary',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}
                >
                    {description}
                </Typography>
                {service && (
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                        {
                            categories.find(({ id }) => id === service.category)
                                ?.label
                        }
                    </Typography>
                )}
            </Stack>
            <Button
                size="small"
                variant={service ? 'outlined' : 'contained'}
                startIcon={<ListAltIcon />}
                onClick={onBrowse}
            >
                {translate(service ? 'change' : 'browse_catalog')}
            </Button>
        </Stack>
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
