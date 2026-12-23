import { useState } from 'react';
import {
    Alert,
    Box,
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
import { SaveButton } from '@lodex/frontend-common/components/SaveButton';
import { useAiSearchConfig } from './useAiSearchConfig';

type Language = (typeof AI_SEARCH_DESCRIPTION_LANGUAGES)[number];

type Settings = {
    enabled: boolean;
    precomputedName: string;
    description: Record<Language, string>;
};

// the settings changed by the admin; a language of the description is one
// setting, so that the other one stays as stored
type Edits = Partial<Omit<Settings, 'description'>> & {
    description?: Partial<Record<Language, string>>;
};

const toSettings = (config: AiSearchConfig | undefined): Settings => ({
    enabled: !!config?.enabled,
    precomputedName: config?.precomputedName ?? '',
    description: {
        fr: config?.description?.fr ?? '',
        en: config?.description?.en ?? '',
    },
});

// what differs from the loaded config: a setting put back to its value is not
// saved, so it does not undo what another admin saved meanwhile
const toChange = (
    settings: Settings,
    stored: Settings,
): Partial<AiSearchConfig> => {
    const description = Object.fromEntries(
        AI_SEARCH_DESCRIPTION_LANGUAGES.filter(
            (language) =>
                settings.description[language] !== stored.description[language],
        ).map((language) => [language, settings.description[language]]),
    );
    return {
        ...(settings.enabled !== stored.enabled && {
            enabled: settings.enabled,
        }),
        ...(settings.precomputedName !== stored.precomputedName && {
            precomputedName: settings.precomputedName || null,
        }),
        ...(Object.keys(description).length > 0 && { description }),
    };
};

export const AiSearchConfigPage = () => {
    const { translate } = useTranslate();
    const { config, precomputedNames, save, isSaving, isLoading } =
        useAiSearchConfig();
    // a change before the config and the precomputed list are loaded would
    // save an incomplete config
    const disabled = isSaving || isLoading;
    // nothing to choose: the AI search needs a precomputed of vectors
    const noPrecomputed = !isLoading && precomputedNames.length === 0;

    const stored = toSettings(config);
    const [edits, setEdits] = useState<Edits>({});
    const settings: Settings = {
        ...stored,
        ...edits,
        description: { ...stored.description, ...edits.description },
    };
    const edit = (change: Edits) =>
        setEdits({
            ...edits,
            ...change,
            description: { ...edits.description, ...change.description },
        });
    const change = toChange(settings, stored);

    const isModified = Object.keys(change).length > 0;
    const handleSave = () => save(change, { onSuccess: () => setEdits({}) });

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
                            disabled={disabled || noPrecomputed}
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
                    {noPrecomputed && (
                        <Alert severity="warning" sx={{ mt: 1 }}>
                            {translate('ai_search_no_precomputed')}
                        </Alert>
                    )}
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
                <SaveButton
                    isFormModified={isModified}
                    disabled={disabled || !isModified}
                    onClick={handleSave}
                />
            </Box>
        </Box>
    );
};

export default AiSearchConfigPage;
