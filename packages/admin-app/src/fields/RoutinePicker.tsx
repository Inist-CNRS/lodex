import RoutineIcon from '@mui/icons-material/AccountTree';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import { Stack, Typography } from '@mui/material';
import { useMemo, useState } from 'react';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import routines from '../../../../src/app/custom/routines/routines-catalog.json';
import routinesPrecomputed from '../../../../src/app/custom/routines/routines-precomputed-catalog.json';
import { CatalogDialog, ChoiceCard, type CatalogItem } from '../ui';

type Routine = {
    id: string;
    url: string;
    doc?: string;
    recommendedWith?: string[];
};

// the routine of a value: its url, maybe followed by its fields
const findRoutine = (catalog: Routine[], value?: string | null) =>
    typeof value === 'string' && value.startsWith('/')
        ? catalog.find(({ url }) => url.includes(value) || value.includes(url))
        : undefined;

// The routine of a value, chosen in a catalog as the format
export const RoutinePicker = ({
    value,
    onChange,
    precomputed = false,
}: {
    value?: string | null;
    onChange(url: string): void;
    precomputed?: boolean;
}) => {
    const { translate, locale } = useTranslate();
    const [isCatalogOpen, setIsCatalogOpen] = useState(false);
    const catalog: Routine[] = precomputed ? routinesPrecomputed : routines;
    const routine = findRoutine(catalog, value);

    const items = useMemo<CatalogItem[]>(() => {
        const collator = new Intl.Collator(locale, {
            numeric: true,
            ignorePunctuation: true,
        });
        return catalog
            .map(({ id, url, doc, recommendedWith }) => ({
                id: url,
                title: translate(`${id}_title`),
                description: [
                    translate(`${id}_description`),
                    recommendedWith?.length
                        ? `${translate('tooltip_recommendedWith')} : ${recommendedWith.join(', ')}`
                        : '',
                ]
                    .filter(Boolean)
                    .join(' — '),
                category: 'routine',
                code: url,
                links: doc
                    ? [
                          {
                              href: doc,
                              label: translate('tooltip_documentation'),
                              icon: <MenuBookIcon fontSize="small" />,
                          },
                      ]
                    : undefined,
            }))
            .sort((a, b) => collator.compare(a.title, b.title));
    }, [catalog, translate, locale]);

    return (
        <>
            <ChoiceCard
                icon={<RoutineIcon />}
                isEmpty={!routine}
                title={
                    routine
                        ? translate(`${routine.id}_title`)
                        : translate('no_routine')
                }
                description={
                    routine
                        ? translate(`${routine.id}_description`)
                        : translate('no_routine_hint')
                }
                footer={
                    routine?.recommendedWith?.length ? (
                        <Stack direction="row" alignItems="center" gap={0.5}>
                            <ThumbUpOutlinedIcon
                                sx={{ fontSize: 14, color: 'text.secondary' }}
                            />
                            <Typography
                                sx={{ fontSize: 11, color: 'text.secondary' }}
                            >
                                {translate('tooltip_recommendedWith')} :{' '}
                                {routine.recommendedWith.join(', ')}
                            </Typography>
                        </Stack>
                    ) : undefined
                }
                docUrl={routine?.doc}
                onBrowse={() => setIsCatalogOpen(true)}
                chooseLabel={translate('enter_a_routine_value')}
                browseTestId="open-routine-catalog"
            />
            <CatalogDialog
                open={isCatalogOpen}
                onClose={() => setIsCatalogOpen(false)}
                title={translate('enter_a_routine_value')}
                subtitle={translate('catalog_routine_count', {
                    smart_count: items.length,
                })}
                searchPlaceholder={translate('catalog_search_routine')}
                items={items}
                categories={[]}
                selectedId={routine?.url}
                onSelect={(url) => {
                    setIsCatalogOpen(false);
                    onChange(url);
                }}
                isList
            />
        </>
    );
};
