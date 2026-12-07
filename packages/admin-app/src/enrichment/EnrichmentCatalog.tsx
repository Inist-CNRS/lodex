import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import enrichers from '../../../../src/app/custom/enrichers/enrichers-catalog.json';
import { ServiceCatalogDialog, useServiceCatalog } from '../ui';

export const useEnrichmentCatalog = () => useServiceCatalog(enrichers, 'ws');

type EnrichmentCatalogProps = {
    isOpen: boolean;
    handleClose: () => void;
};

export const EnrichmentCatalog = ({
    isOpen,
    handleClose,
}: EnrichmentCatalogProps) => {
    const { translate } = useTranslate();
    return (
        <ServiceCatalogDialog
            isOpen={isOpen}
            handleClose={handleClose}
            title={translate('enrichment_catalog_title')}
            catalog={useEnrichmentCatalog()}
        />
    );
};

export default EnrichmentCatalog;
