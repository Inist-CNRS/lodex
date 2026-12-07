import MenuBookIcon from '@mui/icons-material/MenuBook';
import WidgetsIcon from '@mui/icons-material/Widgets';
import { Chip } from '@mui/material';
import { useMemo, useState } from 'react';
import { useController } from 'react-hook-form';

import FormatSettings from '@lodex/frontend-common/formats/FormatSettings';
import {
    FORMATS,
    getFormatInitialArgs,
} from '@lodex/frontend-common/formats/getFormat';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    CatalogDialog,
    ChoiceCard,
    type CatalogCategory,
    type CatalogItem,
} from '../ui';

// The format of the field: a card, the catalog to choose it and its settings
const FormatEdition = () => {
    const { translate } = useTranslate();
    const { field } = useController({ name: 'format' });
    const [isCatalogOpen, setIsCatalogOpen] = useState(false);
    const componentName: string = field.value?.name || '';
    const format = FORMATS.find(
        (format) => format.componentName === componentName,
    );

    const items = useMemo<CatalogItem[]>(
        () =>
            FORMATS.map((format) => ({
                id: format.componentName,
                title: translate(format.name),
                description: translate(format.description),
                category: format.type,
                links: format.docUrl
                    ? [
                          {
                              href: format.docUrl,
                              label: translate('format_documentation'),
                              icon: <MenuBookIcon fontSize="small" />,
                          },
                      ]
                    : undefined,
            })).sort((a, b) => a.title.localeCompare(b.title)),
        [translate],
    );
    const categories = useMemo<CatalogCategory[]>(
        () =>
            [...new Set(FORMATS.map(({ type }) => type))]
                .map((type) => ({ id: type, label: translate(type) }))
                .sort((a, b) =>
                    // "other" last
                    a.id === 'other'
                        ? 1
                        : b.id === 'other'
                          ? -1
                          : a.label.localeCompare(b.label),
                ),
        [translate],
    );

    const handleSelect = (name: string) => {
        setIsCatalogOpen(false);
        // the same format keeps its settings
        if (name !== componentName) {
            field.onChange({ name, args: getFormatInitialArgs(name) });
        }
    };

    return (
        <>
            <ChoiceCard
                icon={<WidgetsIcon />}
                isEmpty={!format}
                title={translate(format ? format.name : 'no_format')}
                description={translate(
                    format ? format.description : 'no_format_hint',
                )}
                footer={
                    format && (
                        <Chip
                            size="small"
                            label={translate(format.type)}
                            sx={{ height: 20, fontSize: 11 }}
                        />
                    )
                }
                docUrl={format?.docUrl}
                onBrowse={() => setIsCatalogOpen(true)}
                chooseLabel={translate('choose_format')}
                onRemove={() => field.onChange(null)}
                removeLabel="format-delete"
                browseTestId="open-format-catalog"
            />
            <CatalogDialog
                open={isCatalogOpen}
                onClose={() => setIsCatalogOpen(false)}
                title={translate('choose_format')}
                subtitle={translate('catalog_format_count', {
                    smart_count: items.length,
                })}
                searchPlaceholder={translate('catalog_search_format')}
                items={items}
                categories={categories}
                selectedId={componentName}
                onSelect={handleSelect}
            />
            <FormatSettings field={field} />
        </>
    );
};

export default FormatEdition;
