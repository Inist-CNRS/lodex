import { useState } from 'react';
import {
    Box,
    Button,
    FormControl,
    FormControlLabel,
    InputLabel,
    MenuItem,
    Select,
    Switch,
    TextField,
    Tooltip,
} from '@mui/material';
import HelpIcon from '@mui/icons-material/HelpOutline';
import {
    AI_SEARCH_DESCRIPTION_LANGUAGES,
    AI_SEARCH_DESCRIPTION_MAX_LENGTH,
    type AiSearchConfig,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useAiSearchConfig } from './useAiSearchConfig';

type Settings = {
    enabled: boolean;
    precomputedName: string;
    description: { fr: string; en: string };
};

const toSettings = (config: AiSearchConfig | undefined): Settings => ({
    enabled: !!config?.enabled,
    precomputedName: config?.precomputedName ?? '',
    description: {
        fr: config?.description?.fr ?? '',
        en: config?.description?.en ?? '',
    },
});

const isChanged = (settings: Settings, stored: Settings) =>
    settings.enabled !== stored.enabled ||
    settings.precomputedName !== stored.precomputedName ||
    AI_SEARCH_DESCRIPTION_LANGUAGES.some(
        (language) =>
            settings.description[language] !== stored.description[language],
    );

export const AiSearchConfigPage = () => {
    const { translate } = useTranslate();
    const { config, precomputedNames, save, isSaving, isLoading } =
        useAiSearchConfig();
    // a change before the config and the precomputed list are loaded would
    // save an incomplete config
    const disabled = isSaving || isLoading;

    const stored = toSettings(config);
    // the settings changed and not saved yet: only those are saved, the
    // others stay as stored, even stored meanwhile by another admin
    const [edits, setEdits] = useState<Partial<Settings>>({});
    const settings = { ...stored, ...edits };
    const edit = (change: Partial<Settings>) =>
        setEdits({ ...edits, ...change });

    const handleSave = () =>
        save(
            {
                ...edits,
                ...('precomputedName' in edits && {
                    precomputedName: edits.precomputedName || null,
                }),
            },
            { onSuccess: () => setEdits({}) },
        );

    return (
        <Box sx={{ p: 2, maxWidth: 500 }}>
            <FormControlLabel
                control={
                    <Switch
                        checked={settings.enabled}
                        disabled={disabled}
                        onChange={(event) =>
                            edit({ enabled: event.target.checked })
                        }
                    />
                }
                label={translate('ai_search')}
            />
            {settings.enabled && (
                <>
                    <FormControl fullWidth sx={{ mt: 2 }}>
                        <InputLabel id="ai-search-precomputed-label">
                            {translate('ai_search_precomputed')}
                        </InputLabel>
                        <Select
                            labelId="ai-search-precomputed-label"
                            label={translate('ai_search_precomputed')}
                            value={
                                precomputedNames.includes(
                                    settings.precomputedName,
                                )
                                    ? settings.precomputedName
                                    : ''
                            }
                            disabled={disabled}
                            onChange={(event) =>
                                edit({ precomputedName: event.target.value })
                            }
                        >
                            {precomputedNames.map((name) => (
                                <MenuItem key={name} value={name}>
                                    {name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    {AI_SEARCH_DESCRIPTION_LANGUAGES.map((language) => (
                        // the help in a "?", like the other settings
                        <Box
                            key={language}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                mt: 3,
                            }}
                        >
                            <TextField
                                id={`ai-search-description-${language}`}
                                label={translate(
                                    `ai_search_description_${language}`,
                                )}
                                placeholder={translate(
                                    'ai_search_greeting_hint',
                                )}
                                value={settings.description[language]}
                                onChange={(event) =>
                                    edit({
                                        description: {
                                            ...settings.description,
                                            [language]: event.target.value,
                                        },
                                    })
                                }
                                inputProps={{
                                    maxLength: AI_SEARCH_DESCRIPTION_MAX_LENGTH,
                                }}
                                disabled={disabled}
                                multiline
                                minRows={2}
                                fullWidth
                            />
                            <Tooltip
                                title={translate(
                                    'ai_search_description_helper',
                                )}
                            >
                                <HelpIcon />
                            </Tooltip>
                        </Box>
                    ))}
                </>
            )}
            <Box sx={{ mt: 3 }}>
                <Button
                    variant="contained"
                    disabled={disabled || !isChanged(settings, stored)}
                    onClick={handleSave}
                >
                    {translate('save')}
                </Button>
            </Box>
        </Box>
    );
};

export default AiSearchConfigPage;
