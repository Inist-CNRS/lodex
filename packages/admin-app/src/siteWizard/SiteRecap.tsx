import { Box, Link, Typography } from '@mui/material';
import { getModelNameKey, type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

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
};

// the aside of the publication step: what the generation will use
export const SiteRecap = ({ choices, models, onEdit }: SiteRecapProps) => {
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
        <Box>
            <Typography variant="h2" fontSize={18} fontWeight={700}>
                {translate('site_wizard_recap_title')}
            </Typography>
            {rows.map(({ label, value, step }) => (
                <Box key={label} sx={{ mt: 2 }}>
                    <Box display="flex" justifyContent="space-between">
                        <Typography color="text.secondary">{label}</Typography>
                        {onEdit && step && (
                            <Link
                                component="button"
                                type="button"
                                onClick={() => onEdit(step)}
                            >
                                {translate('site_wizard_edit')}
                            </Link>
                        )}
                    </Box>
                    <Typography sx={{ wordBreak: 'break-word' }}>
                        {value}
                    </Typography>
                </Box>
            ))}
            <Typography color="text.secondary" sx={{ mt: 3 }}>
                {translate('site_wizard_generation_time')}
            </Typography>
        </Box>
    );
};
