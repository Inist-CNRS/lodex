import { Box, Button, Chip, Paper, Typography } from '@mui/material';
import { getModelNameKey, type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type WizardWelcomeProps = {
    models: CatalogModel[];
    onStart: () => void;
    onManual: () => void;
};

export const WizardWelcome = ({
    models,
    onStart,
    onManual,
}: WizardWelcomeProps) => {
    const { translate } = useTranslate();
    const names = models
        .map(({ id }) => translate(getModelNameKey(id)))
        .join(', ');

    return (
        <Box>
            <Typography color="primary" fontWeight={700}>
                {translate('site_wizard_welcome_eyebrow')}
            </Typography>
            {/* same heading style as the title of the steps */}
            <Typography
                variant="h1"
                fontSize={24}
                fontWeight={700}
                color="text.primary"
            >
                {translate('site_wizard_title')}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
                {translate('site_wizard_welcome_intro')}
            </Typography>
            <Box
                sx={{
                    display: 'grid',
                    gap: 3,
                    mt: 4,
                    gridTemplateColumns: {
                        xs: 'minmax(0, 1fr)',
                        md: 'repeat(2, minmax(0, 1fr))',
                    },
                }}
            >
                <Paper
                    variant="outlined"
                    sx={{
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        alignItems: 'flex-start',
                    }}
                >
                    <Chip
                        color="primary"
                        size="small"
                        label={translate('site_wizard_theme_recommended')}
                    />
                    <Typography variant="h2" fontSize={18} fontWeight={700}>
                        {translate('site_wizard_open')}
                    </Typography>
                    <Typography color="text.secondary">
                        {translate('site_wizard_welcome_model_desc')}
                    </Typography>
                    {models.length === 0 ? (
                        <Typography color="text.secondary" sx={{ mt: 'auto' }}>
                            {translate('site_wizard_no_model')}
                        </Typography>
                    ) : (
                        <>
                            <Typography
                                color="text.secondary"
                                sx={{ mt: 'auto' }}
                            >
                                {translate('site_wizard_models_available', {
                                    names,
                                })}
                            </Typography>
                            <Button variant="contained" onClick={onStart}>
                                {translate('site_wizard_start')}
                            </Button>
                        </>
                    )}
                </Paper>
                <Paper
                    variant="outlined"
                    sx={{
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        alignItems: 'flex-start',
                    }}
                >
                    <Typography variant="h2" fontSize={18} fontWeight={700}>
                        {translate('site_wizard_manual_title')}
                    </Typography>
                    <Typography color="text.secondary">
                        {translate('site_wizard_manual_desc')}
                    </Typography>
                    <Typography color="text.secondary" sx={{ mt: 'auto' }}>
                        {translate('site_wizard_manual_when')}
                    </Typography>
                    <Button variant="outlined" onClick={onManual}>
                        {translate('site_wizard_manual_button')}
                    </Button>
                </Paper>
            </Box>
        </Box>
    );
};
