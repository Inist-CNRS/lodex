import { useState } from 'react';
import {
    Box,
    FormControlLabel,
    Link,
    Radio,
    RadioGroup,
    TextField,
    Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { getModelNameKey, type CatalogModel } from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type ModelStepProps = {
    models: CatalogModel[];
    selectedId: string;
    onSelect: (id: string) => void;
    onManual: () => void;
};

// case and accents do not matter: "theses" finds "Thèses.fr"
const normalize = (text: string) =>
    text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLocaleLowerCase();

export const matchesModelSearch = (name: string, search: string) =>
    normalize(name).includes(normalize(search));

export const ModelStep = ({
    models,
    selectedId,
    onSelect,
    onManual,
}: ModelStepProps) => {
    const { translate } = useTranslate();
    const [search, setSearch] = useState('');
    const named = models.map((model) => ({
        id: model.id,
        name: translate(getModelNameKey(model.id)),
    }));
    const shown = named.filter(({ name }) => matchesModelSearch(name, search));

    return (
        <Box>
            <Typography color="text.secondary">
                {translate('site_wizard_model_intro')}
            </Typography>
            {models.length === 0 ? (
                <Typography color="text.secondary" sx={{ mt: 2 }}>
                    {translate('site_wizard_no_model')}
                </Typography>
            ) : (
                <>
                    <TextField
                        fullWidth
                        variant="standard"
                        sx={{ mt: 2, mb: 2 }}
                        label={translate('site_wizard_model_search')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {shown.length === 0 && (
                        <Typography color="text.secondary">
                            {translate('site_wizard_model_no_result')}
                        </Typography>
                    )}
                    <RadioGroup
                        value={selectedId}
                        onChange={(e) => onSelect(e.target.value)}
                        sx={{
                            display: 'grid',
                            gridTemplateColumns:
                                'repeat(auto-fill, minmax(170px, 1fr))',
                            gap: 1,
                        }}
                    >
                        {shown.map(({ id, name }) => (
                            <FormControlLabel
                                key={id}
                                value={id}
                                label={name}
                                control={<Radio />}
                                sx={(theme) => ({
                                    m: 0,
                                    height: 56,
                                    pr: 1,
                                    border: 1,
                                    borderColor: 'divider',
                                    borderRadius: `${theme.shape.borderRadius}px`,
                                    ...(selectedId === id && {
                                        border: 2,
                                        borderColor: 'primary.main',
                                        backgroundColor: alpha(
                                            theme.palette.primary.main,
                                            0.1,
                                        ),
                                    }),
                                })}
                            />
                        ))}
                    </RadioGroup>
                </>
            )}
            <Typography color="text.secondary" sx={{ mt: 3 }}>
                {translate('site_wizard_model_missing')}{' '}
                <Link component="button" type="button" onClick={onManual}>
                    {translate('site_wizard_manual_link')}
                </Link>
            </Typography>
        </Box>
    );
};
