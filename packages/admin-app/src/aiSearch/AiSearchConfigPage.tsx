import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import { useState } from 'react';
import {
    Box,
    FormControl,
    FormControlLabel,
    FormHelperText,
    InputLabel,
    MenuItem,
    Select,
    Switch,
    TextField,
} from '@mui/material';
import {
    AI_SEARCH_DESCRIPTION_LANGUAGES,
    AI_SEARCH_DESCRIPTION_MAX_LENGTH,
    type AiSearchConfig,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    ActionDock,
    DockPage,
    FormSection,
    FormSections,
    HelpTip,
    PageHeader,
} from '../ui';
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
    // nothing to choose: the routine needs a precomputed of the vectors script
    const hasNoPrecomputed = !isLoading && precomputedNames.length === 0;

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
        <DockPage
            dock={
                <ActionDock
                    isDirty={isModified}
                    onCancel={() => setEdits({})}
                    onSave={handleSave}
                    isSaveDisabled={disabled}
                    isCancelDisabled={isSaving}
                />
            }
        >
            <Box sx={{ maxWidth: 640 }}>
                <PageHeader
                    icon={<QuestionAnswerIcon color="primary" />}
                    title={translate('ai_search')}
                />
                <FormSections>
                    <FormSection
                        title={translate('settings')}
                        description={translate('ai_search_description')}
                    >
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
                            label={translate('ai_search_enable')}
                        />
                        {settings.enabled && (
                            <FormControl
                                fullWidth
                                disabled={disabled || hasNoPrecomputed}
                            >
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
                                    onChange={(event) =>
                                        edit({
                                            precomputedName: event.target.value,
                                        })
                                    }
                                >
                                    {precomputedNames.map((name) => (
                                        <MenuItem key={name} value={name}>
                                            {name}
                                        </MenuItem>
                                    ))}
                                </Select>
                                {hasNoPrecomputed && (
                                    <FormHelperText>
                                        {translate('ai_search_no_precomputed')}
                                    </FormHelperText>
                                )}
                            </FormControl>
                        )}
                        {settings.enabled &&
                            AI_SEARCH_DESCRIPTION_LANGUAGES.map((language) => (
                                // the help in a "?", like the other settings
                                <Box
                                    key={language}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1,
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
                                                    [language]:
                                                        event.target.value,
                                                },
                                            })
                                        }
                                        inputProps={{
                                            maxLength:
                                                AI_SEARCH_DESCRIPTION_MAX_LENGTH,
                                        }}
                                        disabled={disabled}
                                        multiline
                                        minRows={2}
                                        fullWidth
                                    />
                                    <HelpTip>
                                        {translate(
                                            'ai_search_description_helper',
                                        )}
                                    </HelpTip>
                                </Box>
                            ))}
                    </FormSection>
                </FormSections>
            </Box>
        </DockPage>
    );
};

export default AiSearchConfigPage;
