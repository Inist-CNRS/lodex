import { useId, useState } from 'react';
import {
    Box,
    FormControlLabel,
    Link,
    OutlinedInput,
    Radio,
    RadioGroup,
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
    const searchId = useId();
    const named = models.map((model) => ({
        id: model.id,
        name: translate(getModelNameKey(model.id)),
    }));
    const shown = named.filter(({ name }) => matchesModelSearch(name, search));

    return (
        <Box display="flex" flexDirection="column" gap={3}>
            <Typography
                color="text.secondary"
                fontSize={14}
                lineHeight={1.55}
                maxWidth={600}
            >
                {translate('site_wizard_model_intro')}
            </Typography>
            {models.length === 0 ? (
                <Typography color="text.secondary">
                    {translate('site_wizard_no_model')}
                </Typography>
            ) : (
                <>
                    <Box
                        display="flex"
                        flexDirection="column"
                        gap={0.75}
                        maxWidth={360}
                    >
                        <Typography
                            component="label"
                            htmlFor={searchId}
                            fontSize={12}
                            color="text.secondary"
                        >
                            {translate('site_wizard_model_search')}
                        </Typography>
                        <OutlinedInput
                            id={searchId}
                            type="search"
                            size="small"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            sx={{
                                backgroundColor: 'background.paper',
                            }}
                        />
                    </Box>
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
                            // 3 models per row, fewer on a narrow screen
                            gridTemplateColumns: {
                                xs: 'minmax(0, 1fr)',
                                sm: 'repeat(2, minmax(0, 1fr))',
                                md: 'repeat(3, minmax(0, 1fr))',
                            },
                            gap: 1.5,
                        }}
                    >
                        {shown.map(({ id, name }) => (
                            <FormControlLabel
                                key={id}
                                value={id}
                                label={name}
                                control={<Radio size="small" />}
                                slotProps={{
                                    typography: {
                                        fontSize: 14,
                                        fontWeight: 600,
                                    },
                                }}
                                sx={(theme) => ({
                                    m: 0,
                                    minHeight: 56,
                                    boxSizing: 'border-box',
                                    pr: 1.5,
                                    pl: 0.5,
                                    backgroundColor:
                                        theme.palette.background.paper,
                                    border: 1,
                                    borderColor: 'divider',
                                    borderRadius: `${theme.shape.borderRadius * 2}px`,
                                    ...(selectedId === id && {
                                        border: 2,
                                        pl: '3px',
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
            <Typography color="text.secondary" fontSize={14}>
                {translate('site_wizard_model_missing')}{' '}
                <Link
                    component="button"
                    type="button"
                    onClick={onManual}
                    sx={{ fontSize: 'inherit', verticalAlign: 'baseline' }}
                >
                    {translate('site_wizard_manual_link')}
                </Link>
            </Typography>
        </Box>
    );
};
