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
};

type EditableStep = 'model' | 'data' | 'personalization';

type SiteRecapProps = {
    choices: SiteRecapChoices;
    models: CatalogModel[];
    // without it, the recap is read only
    onEdit?: (step: EditableStep) => void;
    // the generation is over: its duration no longer matters
    isGenerated?: boolean;
};

// the aside of the publication step: what the generation will use
export const SiteRecap = ({
    choices,
    models,
    onEdit,
    isGenerated,
}: SiteRecapProps) => {
    const { translate } = useTranslate();
    const rows: { label: string; value: string; step?: EditableStep }[] = [
        {
            label: translate('site_wizard_step_model'),
            value: models.some(({ id }) => id === choices.modelId)
                ? translate(getModelNameKey(choices.modelId))
                : '—',
            step: 'model',
        },
        {
            label: translate('site_wizard_step_data'),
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
            <Typography variant="h2" fontSize={16} fontWeight={600}>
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
                            fontSize={14}
                            color="text.secondary"
                            sx={{ opacity: 0.75 }}
                        >
                            {label}
                        </Typography>
                        <Typography
                            component="dd"
                            fontSize={16}
                            sx={{ m: 0, wordBreak: 'break-word' }}
                        >
                            {value}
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
            {!isGenerated && (
                <Typography
                    color="text.secondary"
                    fontSize={16}
                    lineHeight={1.6}
                    sx={{ pt: 1 }}
                >
                    {translate('site_wizard_generation_time')}
                </Typography>
            )}
        </Box>
    );
};
