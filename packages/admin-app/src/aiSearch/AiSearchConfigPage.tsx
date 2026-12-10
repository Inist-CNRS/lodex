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
} from '@mui/material';
import {
    AI_SEARCH_DESCRIPTION_LANGUAGES,
    AI_SEARCH_DESCRIPTION_MAX_LENGTH,
    type AiSearchDescription,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useAiSearchConfig } from './useAiSearchConfig';

type DescriptionFieldsProps = {
    stored: AiSearchDescription | undefined;
    disabled: boolean;
    onSave: (
        description: AiSearchDescription,
        options: { onSuccess: () => void },
    ) => void;
};

// the texts are saved with their own button: a save per key stroke would
// re-read and rewrite the whole config
const DescriptionFields = ({
    stored,
    disabled,
    onSave,
}: DescriptionFieldsProps) => {
    const { translate } = useTranslate();
    const storedTexts = { fr: stored?.fr ?? '', en: stored?.en ?? '' };
    // null until edited: an unedited form follows the stored texts, even
    // stored meanwhile by another admin
    const [draft, setDraft] = useState<typeof storedTexts | null>(null);
    const texts = draft ?? storedTexts;
    const changed = AI_SEARCH_DESCRIPTION_LANGUAGES.some(
        (language) => texts[language] !== storedTexts[language],
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 3 }}>
            {AI_SEARCH_DESCRIPTION_LANGUAGES.map((language) => (
                <TextField
                    key={language}
                    id={`ai-search-description-${language}`}
                    label={translate(`ai_search_description_${language}`)}
                    placeholder={translate('ai_search_greeting_hint')}
                    helperText={translate('ai_search_description_helper')}
                    value={texts[language]}
                    onChange={(event) =>
                        setDraft({ ...texts, [language]: event.target.value })
                    }
                    inputProps={{ maxLength: AI_SEARCH_DESCRIPTION_MAX_LENGTH }}
                    disabled={disabled}
                    multiline
                    minRows={2}
                    fullWidth
                />
            ))}
            <Box>
                <Button
                    variant="contained"
                    disabled={disabled || !changed}
                    onClick={() =>
                        onSave(texts, { onSuccess: () => setDraft(null) })
                    }
                >
                    {translate('ai_search_description_save')}
                </Button>
            </Box>
        </Box>
    );
};

export const AiSearchConfigPage = () => {
    const { translate } = useTranslate();
    const { config, precomputedNames, save, isSaving, isLoading } =
        useAiSearchConfig();
    // a change before the config and the precomputed list are loaded would
    // save an incomplete config
    const disabled = isSaving || isLoading;

    const enabled = !!config?.enabled;
    const precomputedName = config?.precomputedName ?? '';

    return (
        <Box sx={{ p: 2, maxWidth: 500 }}>
            <FormControlLabel
                control={
                    <Switch
                        checked={enabled}
                        disabled={disabled}
                        onChange={(event) =>
                            save({ enabled: event.target.checked })
                        }
                    />
                }
                label={translate('ai_search')}
            />
            {enabled && (
                <FormControl fullWidth sx={{ mt: 2 }}>
                    <InputLabel id="ai-search-precomputed-label">
                        {translate('ai_search_precomputed')}
                    </InputLabel>
                    <Select
                        labelId="ai-search-precomputed-label"
                        label={translate('ai_search_precomputed')}
                        value={
                            precomputedNames.includes(precomputedName)
                                ? precomputedName
                                : ''
                        }
                        disabled={disabled}
                        onChange={(event) =>
                            save({
                                precomputedName: event.target.value || null,
                            })
                        }
                    >
                        {precomputedNames.map((name) => (
                            <MenuItem key={name} value={name}>
                                {name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            )}
            {enabled && (
                <DescriptionFields
                    stored={config?.description}
                    disabled={disabled}
                    onSave={(description, options) =>
                        save({ description }, options)
                    }
                />
            )}
        </Box>
    );
};

export default AiSearchConfigPage;
