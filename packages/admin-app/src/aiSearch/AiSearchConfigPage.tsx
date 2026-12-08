import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import {
    Box,
    FormControl,
    FormControlLabel,
    FormHelperText,
    InputLabel,
    MenuItem,
    Select,
    Switch,
} from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { FormSection, FormSections, PageHeader } from '../ui';
import { useAiSearchConfig } from './useAiSearchConfig';

export const AiSearchConfigPage = () => {
    const { translate } = useTranslate();
    const { config, precomputedNames, save, isSaving, isLoading } =
        useAiSearchConfig();
    // a change before the config and the precomputed list are loaded would
    // save an incomplete config
    const disabled = isSaving || isLoading;
    // nothing to choose: the routine needs a precomputed of the vectors script
    const hasNoPrecomputed = !isLoading && precomputedNames.length === 0;

    const enabled = !!config?.enabled;
    const precomputedName = config?.precomputedName ?? '';

    return (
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
                                checked={enabled}
                                disabled={disabled}
                                onChange={(event) =>
                                    save({
                                        enabled: event.target.checked,
                                        precomputedName:
                                            config?.precomputedName ?? null,
                                    })
                                }
                            />
                        }
                        label={translate('ai_search_enable')}
                    />
                    {enabled && (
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
                                    precomputedNames.includes(precomputedName)
                                        ? precomputedName
                                        : ''
                                }
                                onChange={(event) =>
                                    save({
                                        enabled: true,
                                        precomputedName:
                                            event.target.value || null,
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
                </FormSection>
            </FormSections>
        </Box>
    );
};

export default AiSearchConfigPage;
