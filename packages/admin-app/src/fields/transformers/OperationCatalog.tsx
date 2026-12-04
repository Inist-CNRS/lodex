import MenuBookIcon from '@mui/icons-material/MenuBook';
import { useMemo } from 'react';

import { getTransformersMetas } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { CatalogDialog, type CatalogItem } from '../../ui';

interface OperationCatalogProps {
    // the operations of this type only
    type?: string | null;
    selectedId?: string;
    onSelect(operation: string): void;
    onClose(): void;
}

// The catalog of the transformation operations, with their description and
// documentation
export const OperationCatalog = ({
    type,
    selectedId,
    onSelect,
    onClose,
}: OperationCatalogProps) => {
    const { translate } = useTranslate();
    const items = useMemo<CatalogItem[]>(
        () =>
            (
                getTransformersMetas(type) as {
                    name: string;
                    docUrl?: string;
                }[]
            ).map(({ name, docUrl }) => ({
                id: name,
                title: name,
                description: translate(`transformer_${name}`),
                category: 'operation',
                links: docUrl
                    ? [
                          {
                              href: docUrl,
                              label: translate('tooltip_documentation'),
                              icon: <MenuBookIcon fontSize="small" />,
                          },
                      ]
                    : undefined,
            })),
        [type, translate],
    );

    return (
        <CatalogDialog
            open
            onClose={onClose}
            title={translate('select_an_operation')}
            subtitle={translate('catalog_operation_count', {
                smart_count: items.length,
            })}
            searchPlaceholder={translate('catalog_search_operation')}
            items={items}
            categories={[]}
            selectedId={selectedId}
            onSelect={onSelect}
            isList
        />
    );
};

export default OperationCatalog;
