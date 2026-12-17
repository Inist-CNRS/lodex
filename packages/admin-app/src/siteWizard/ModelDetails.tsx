import { Box, Link, Typography, type Theme } from '@mui/material';
import {
    getModelDescriptionKey,
    getModelTitleKey,
    type CatalogModel,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { modelScreenshots } from './modelScreenshots';

// the frame of the asides of the steps
export const asideCardSx = (theme: Theme) => ({
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    p: 3,
    backgroundColor: 'background.paper',
    border: 1,
    borderColor: 'divider',
    borderRadius: `${theme.shape.borderRadius * 2}px`,
});

// the aside of the model step: what the chosen model is and expects
export const ModelDetails = ({ model }: { model: CatalogModel }) => {
    const { translate } = useTranslate();
    const screenshot = modelScreenshots[model.id];
    return (
        <Box sx={asideCardSx}>
            <Typography variant="h2" fontSize={16} fontWeight={700}>
                {translate(getModelTitleKey(model.id))}
            </Typography>
            <Typography
                fontSize={14}
                lineHeight={1.5}
                color="text.secondary"
                sx={{ whiteSpace: 'pre-line' }}
            >
                {translate(getModelDescriptionKey(model.id))}
            </Typography>
            <Box component="dl" sx={{ m: 0 }}>
                <Typography component="dt" fontSize={12} color="text.secondary">
                    {translate('site_wizard_import_mode', {
                        smart_count: model.importTypes.length,
                    })}
                </Typography>
                <Typography component="dd" fontSize={15} sx={{ m: 0 }}>
                    {model.importTypes
                        .map((type) => translate(`upload_by_${type}`))
                        .join(', ')}
                </Typography>
            </Box>
            {screenshot && (
                <Box
                    component="img"
                    src={screenshot}
                    alt={translate('site_wizard_screenshot_alt')}
                    sx={{
                        // a thumbnail of the top of the site, the same size
                        // for every model
                        display: 'block',
                        width: '100%',
                        aspectRatio: '16 / 10',
                        objectFit: 'cover',
                        objectPosition: 'top',
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1,
                    }}
                />
            )}
            {model.doc && (
                <Link
                    href={model.doc}
                    target="_blank"
                    rel="noopener noreferrer"
                    fontSize={14}
                >
                    {translate('site_wizard_documentation_link')}
                </Link>
            )}
            {model.demo && (
                <Link
                    href={model.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                    fontSize={14}
                >
                    {translate('site_wizard_demo_link')}
                </Link>
            )}
        </Box>
    );
};
