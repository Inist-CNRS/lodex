import { Box, Link, Typography } from '@mui/material';
import {
    getModelDescriptionKey,
    getModelTitleKey,
    type CatalogModel,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// the aside of the model step: what the chosen model is and expects
export const ModelDetails = ({ model }: { model: CatalogModel }) => {
    const { translate } = useTranslate();
    return (
        <Box>
            {model.screenshot && (
                <Box
                    component="img"
                    src={model.screenshot}
                    alt={translate('site_wizard_screenshot_alt')}
                    sx={{
                        width: '100%',
                        mb: 2,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1,
                    }}
                />
            )}
            <Typography variant="h2" fontSize={18} fontWeight={700}>
                {translate(getModelTitleKey(model.id))}
            </Typography>
            <Typography sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                {translate(getModelDescriptionKey(model.id))}
            </Typography>
            <Typography sx={{ mt: 2 }} fontWeight={700}>
                {translate('site_wizard_expected_data')}
            </Typography>
            <Typography color="text.secondary">
                {model.importTypes
                    .map((type) => translate(`upload_by_${type}`))
                    .join(', ')}
            </Typography>
            <Box display="flex" gap={2} sx={{ mt: 2 }}>
                {model.doc && (
                    <Link
                        href={model.doc}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {translate('site_wizard_documentation_link')}
                    </Link>
                )}
                {model.demo && (
                    <Link
                        href={model.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {translate('site_wizard_demo_link')}
                    </Link>
                )}
            </Box>
        </Box>
    );
};
