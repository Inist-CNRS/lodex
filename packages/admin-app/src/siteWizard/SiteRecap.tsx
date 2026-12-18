import { Box, Link, Typography } from '@mui/material';
import { getModelNameKey, type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { asideCardSx } from './ModelDetails';

export type SiteRecapChoices = {
    modelId: string;
    dataSummary: string;
    siteName: string;
    // the display name of the theme
    theme: string;
    autoPublish: boolean;
    // absent when the model does not offer the AI search
    aiSearch?: boolean;
};

export type EditableStep = 'model' | 'data' | 'personalization' | 'aiSearch';

type SiteRecapProps = {
    choices: SiteRecapChoices;
    models: CatalogModel[];
    // without it, the recap is read only
    onEdit?: (step: EditableStep) => void;
    // the generation is over: no word about its duration
    isDone?: boolean;
};

// the aside of the publication step: what the generation will use
export const SiteRecap = ({
    choices,
    models,
    onEdit,
    isDone = false,
}: SiteRecapProps) => {
    const { translate } = useTranslate();
    const aiSearchRows =
        choices.aiSearch === undefined
            ? []
            : [
                  {
                      label: translate('site_recap_ai_search'),
                      value: translate(choices.aiSearch ? 'yes' : 'no'),
                      step: 'aiSearch' as const,
                  },
              ];
    const rows: { label: string; value: string; step?: EditableStep }[] = [
        {
            label: translate('site_wizard_step_model'),
            value: models.some(({ id }) => id === choices.modelId)
                ? translate(getModelNameKey(choices.modelId))
                : '—',
            step: 'model',
        },
        {
            label: translate('site_wizard_import_mode', { smart_count: 1 }),
            value: choices.dataSummary || '—',
            step: 'data',
        },
        {
            label: translate('site_wizard_recap_site_name'),
            value: choices.siteName || '—',
            step: 'personalization',
        },
        {
            label: translate('site_wizard_theme_title'),
            value: choices.theme || '—',
            step: 'personalization',
        },
        ...aiSearchRows,
        {
            label: translate('site_wizard_publish_title'),
            value: translate(
                choices.autoPublish
                    ? 'site_wizard_recap_publication_auto'
                    : 'site_wizard_recap_publication_review',
            ),
        },
    ];
    return (
        <Box sx={(theme) => ({ ...asideCardSx(theme), gap: 2.5 })}>
            <Typography variant="h2" fontSize={16} fontWeight={700}>
                {translate('site_wizard_recap_title')}
            </Typography>
            <Box
                component="dl"
                sx={{
                    m: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.75,
                }}
            >
                {rows.map(({ label, value, step }) => (
                    <Box
                        key={label}
                        display="flex"
                        flexDirection="column"
                        gap={0.25}
                    >
                        <Typography
                            component="dt"
                            fontSize={12}
                            color="text.secondary"
                            sx={{ opacity: 0.75 }}
                        >
                            {label}
                        </Typography>
                        <Typography
                            component="dd"
                            fontSize={15}
                            sx={{ m: 0, wordBreak: 'break-word' }}
                        >
                            {/* a long value (a query URL) stops at 5 lines
                                and "…", the whole value on hover. Inline: the
                                edit link stays next to it */}
                            <Box
                                component="span"
                                title={value}
                                sx={{
                                    display: '-webkit-inline-box',
                                    WebkitBoxOrient: 'vertical',
                                    WebkitLineClamp: 5,
                                    overflow: 'hidden',
                                    // hidden overflow moves its baseline to
                                    // its bottom edge: the link would sit
                                    // lower than the text
                                    verticalAlign: 'top',
                                }}
                            >
                                {value}
                            </Box>
                            {onEdit && step && (
                                <>
                                    {' · '}
                                    <Link
                                        component="button"
                                        type="button"
                                        onClick={() => onEdit(step)}
                                        sx={{
                                            fontSize: 'inherit',
                                            verticalAlign: 'baseline',
                                        }}
                                    >
                                        {translate('site_wizard_edit')}
                                    </Link>
                                </>
                            )}
                        </Typography>
                    </Box>
                ))}
            </Box>
            {!isDone && (
                <Typography
                    color="text.secondary"
                    fontSize={14}
                    lineHeight={1.6}
                    sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}
                >
                    {translate('site_wizard_generation_time')}
                </Typography>
            )}
        </Box>
    );
};
