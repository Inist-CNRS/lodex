import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import ApiIcon from '@mui/icons-material/Api';
import CodeIcon from '@mui/icons-material/Code';
import HubIcon from '@mui/icons-material/Hub';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { alpha, Box } from '@mui/material';
import { useMemo } from 'react';
import { useController } from 'react-hook-form';
import enrichers from '../../../../src/app/custom/enrichers/enrichers-catalog.json';
import { CatalogDialog, type CatalogItem } from '../ui';

const translatePrefix = 'ws';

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

// The web services of the catalog, as catalog items whose id is their URL
export const useEnrichmentCatalog = () => {
    const { translate } = useTranslate();
    return useMemo(() => {
        const items: CatalogItem[] = enrichers.map((enricher) => ({
            id: enricher.url,
            title: translate(`${translatePrefix}_${enricher.id}_title`),
            description: translate(
                `${translatePrefix}_${enricher.id}_description`,
            ),
            category: enricher.type,
            code: enricher.url.replace(/^https?:\/\//, ''),
            links: [
                {
                    href: enricher.code,
                    label: translate('tooltip_documentation'),
                    icon: <CodeIcon fontSize="small" />,
                },
                {
                    href: enricher.objectifTDM,
                    label: translate('tooltip_objectifTDM'),
                    icon: <MenuBookIcon fontSize="small" />,
                },
                {
                    href: enricher.swagger,
                    label: translate('tooltip_swagger'),
                    icon: <ApiIcon fontSize="small" />,
                },
            ].filter(({ href }) => !!href) as CatalogItem['links'],
        }));
        const categories = [...new Set(enrichers.map(({ type }) => type))]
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
    }, [translate]);
};

type EnrichmentCatalogProps = {
    isOpen: boolean;
    handleClose: () => void;
};

export const EnrichmentCatalog = ({
    isOpen,
    handleClose,
}: EnrichmentCatalogProps) => {
    const { translate } = useTranslate();
    const { items, categories } = useEnrichmentCatalog();
    const { field } = useController({ name: 'webServiceUrl' });
    return (
        <CatalogDialog
            open={isOpen}
            onClose={handleClose}
            title={translate('enrichment_catalog_title')}
            items={items}
            categories={categories}
            subtitle={translate('catalog_service_count', {
                smart_count: items.length,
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

export default EnrichmentCatalog;
