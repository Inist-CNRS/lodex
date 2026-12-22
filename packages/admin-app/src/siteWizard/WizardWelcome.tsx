import { Box, Button, Chip, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { getModelNameKey, type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import type { ReactNode } from 'react';

type WizardWelcomeProps = {
    models: CatalogModel[];
    onStart: () => void;
    onManual: () => void;
};

const Card = ({
    isHighlighted = false,
    flex,
    children,
}: {
    isHighlighted?: boolean;
    flex: string;
    children: ReactNode;
}) => (
    <Box
        component="section"
        sx={(theme) => ({
            flex,
            boxSizing: 'border-box',
            p: 4,
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            alignItems: 'flex-start',
            backgroundColor: 'background.paper',
            border: isHighlighted ? 2 : 1,
            borderColor: isHighlighted ? 'primary.main' : 'divider',
            borderRadius: `${theme.shape.borderRadius * 2}px`,
        })}
    >
        {children}
    </Box>
);

const Text = ({ children }: { children: ReactNode }) => (
    <Typography color="text.secondary" fontSize={16} lineHeight={1.55}>
        {children}
    </Typography>
);

const Hint = ({ children }: { children: ReactNode }) => (
    <Typography color="text.secondary" fontSize={16} sx={{ opacity: 0.75 }}>
        {children}
    </Typography>
);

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
        <Box display="flex" flexDirection="column" gap={5} pt={3}>
            <Box display="flex" flexDirection="column" gap={1.5}>
                <Typography
                    color="primary"
                    fontSize={16}
                    fontWeight={500}
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                >
                    {translate('site_wizard_welcome_eyebrow')}
                </Typography>
                <Typography
                    variant="h1"
                    fontSize={40}
                    lineHeight={1.15}
                    fontWeight={600}
                    color="text.primary"
                >
                    {translate('site_wizard_title')}
                </Typography>
                <Typography
                    color="text.secondary"
                    fontSize={18}
                    lineHeight={1.5}
                    maxWidth={640}
                >
                    {translate('site_wizard_welcome_intro')}
                </Typography>
            </Box>
            <Box display="flex" flexWrap="wrap" gap={3} alignItems="stretch">
                <Card isHighlighted flex="3 1 420px">
                    <Chip
                        color="primary"
                        size="small"
                        label={translate('site_wizard_theme_recommended')}
                        sx={{ fontWeight: 600 }}
                    />
                    <Typography
                        variant="h2"
                        fontSize={24}
                        lineHeight={1.25}
                        fontWeight={600}
                    >
                        {translate('site_wizard_open')}
                    </Typography>
                    <Text>{translate('site_wizard_welcome_model_desc')}</Text>
                    {models.length === 0 ? (
                        <Hint>{translate('site_wizard_no_model')}</Hint>
                    ) : (
                        <>
                            <Hint>
                                {translate('site_wizard_models_available', {
                                    names,
                                })}
                            </Hint>
                            <Button
                                variant="contained"
                                onClick={onStart}
                                endIcon={<ArrowForwardIcon />}
                                sx={{ mt: 'auto', minHeight: 48, px: 3 }}
                            >
                                {translate('site_wizard_start')}
                            </Button>
                        </>
                    )}
                </Card>
                <Card flex="2 1 300px">
                    <Chip
                        size="small"
                        label={translate('advanced')}
                        sx={{ fontWeight: 600 }}
                    />
                    <Typography
                        variant="h2"
                        fontSize={24}
                        lineHeight={1.3}
                        fontWeight={600}
                    >
                        {translate('site_wizard_manual_title')}
                    </Typography>
                    <Text>{translate('site_wizard_manual_desc')}</Text>
                    <Hint>{translate('site_wizard_manual_when')}</Hint>
                    <Button
                        variant="outlined"
                        onClick={onManual}
                        sx={{ mt: 'auto', minHeight: 48, px: 2.5 }}
                    >
                        {translate('site_wizard_manual_button')}
                    </Button>
                </Card>
            </Box>
        </Box>
    );
};
