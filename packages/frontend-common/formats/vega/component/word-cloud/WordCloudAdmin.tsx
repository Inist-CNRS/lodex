import {
    Checkbox,
    FormControlLabel,
    MenuItem,
    Stack,
    Switch,
    TextField,
} from '@mui/material';
import { useState } from 'react';
import { useTranslate } from '../../../../i18n/I18NContext';
import ColorPickerParamsAdmin from '../../../utils/components/admin/ColorPickerParamsAdmin';
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import {
    buildWordCloudSpec,
    defaultArgs,
    type WordCloudArgs,
} from '../../models/WordCloud';
import { WordCloudPreview } from './WordCloudView';

export { defaultArgs };
const values = [
    'Science ouverte',
    'Bibliométrie',
    'Données',
    'Recherche',
    'Accès ouvert',
    'Publications',
    'Archives',
    'Métadonnées',
    'Revues',
    'Innovation',
    'Édition',
    'Citations',
    'Collaboration',
    'Science',
    'Documentation',
    'Évaluation',
    'Bibliothèques',
    'Enquêtes',
    'Logiciels',
    'Données ouvertes',
    'HAL',
    'DOI',
    'ISTEX',
    'OpenAlex',
    'Corpus',
    'LODEX',
    'Partage',
    'FAIR',
    'Analyse',
    'Thèses',
].map((_id, i) => ({ _id, value: Math.round(300 / (i + 1)) }));
const datasets = [{ name: 'distinct-by', total: values.length, values }];
const NumberField = ({
    label,
    value,
    min,
    max = Number.MAX_SAFE_INTEGER,
    onChange,
}: {
    label: string;
    value: number;
    min: number;
    max?: number;
    onChange: (value: number) => void;
}) => {
    const [draft, setDraft] = useState<string | null>(null);
    const commit = () => {
        const number = Number(draft);
        if (draft && Number.isSafeInteger(number)) {
            const next = Math.min(max, Math.max(min, number));
            if (next !== value) onChange(next);
        }
        setDraft(null);
    };
    return (
        <TextField
            fullWidth
            type="number"
            label={label}
            inputProps={{ min, max, step: 1 }}
            value={draft ?? value}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
                if (event.key === 'Enter') {
                    event.preventDefault();
                    commit();
                }
            }}
        />
    );
};

const WordCloudAdmin = ({
    args = {},
    onChange,
}: {
    args?: WordCloudArgs;
    onChange: (args: WordCloudArgs) => void;
}) => {
    const { translate } = useTranslate();
    const o = { ...defaultArgs, ...args };
    const update = (patch: WordCloudArgs) => onChange({ ...o, ...patch });
    const numberField = (
        key:
            | 'limit'
            | 'length'
            | 'threshold'
            | 'minFont'
            | 'maxFont'
            | 'gap'
            | 'height',
        min: number,
        max?: number,
    ) => (
        <NumberField
            label={translate('wc_' + key)}
            value={o[key]}
            min={min}
            max={max}
            onChange={(value) => update({ [key]: value })}
        />
    );
    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <RoutineParamsAdmin
                        showMaxSize
                        params={o.params}
                        onChange={(params) =>
                            update({
                                params: {
                                    ...o.params,
                                    maxSize: params.maxSize ?? 1000,
                                },
                            })
                        }
                    />
                    <TextField
                        multiline
                        minRows={2}
                        label={translate('wc_exclude')}
                        value={o.exclude}
                        onChange={(e) => update({ exclude: e.target.value })}
                    />
                    {numberField('length', 1)}
                    {numberField('threshold', 1)}
                    {numberField('limit', 1)}
                </Stack>
            </FormatDataParamsFieldSet>
            <FormatChartParamsFieldSet defaultExpanded>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <FormControlLabel
                        label={translate('advancedMode')}
                        control={
                            <Switch
                                checked={o.advancedMode}
                                onChange={(_, advancedMode) =>
                                    update({ advancedMode })
                                }
                            />
                        }
                    />
                    {o.advancedMode ? (
                        <VegaAdvancedMode
                            value={
                                o.advancedModeSpec ??
                                JSON.stringify(
                                    buildWordCloudSpec(o, translate),
                                    null,
                                    2,
                                )
                            }
                            onClear={() => update({ advancedModeSpec: null })}
                            onChange={(advancedModeSpec) =>
                                update({ advancedModeSpec })
                            }
                        />
                    ) : (
                        <>
                            {numberField('height', 100, 4000)}
                            {numberField('minFont', 1, o.maxFont)}
                            {numberField('maxFont', o.minFont, 300)}
                            {numberField('gap', 0, 100)}
                            <TextField
                                select
                                label={translate('wc_angle')}
                                value={o.angle}
                                onChange={(e) =>
                                    update({ angle: e.target.value })
                                }
                            >
                                {['flat', 'diagonal', 'vertical'].map((key) => (
                                    <MenuItem key={key} value={key}>
                                        {translate('wc_' + key)}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <FormControlLabel
                                label={translate('toggle_tooltip')}
                                control={
                                    <Checkbox
                                        checked={o.tooltip}
                                        onChange={(_, tooltip) =>
                                            update({ tooltip })
                                        }
                                    />
                                }
                            />
                            <ColorPickerParamsAdmin
                                colors={o.colors}
                                onChange={(colors) => update({ colors })}
                            />
                        </>
                    )}
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={o}
                datasets={datasets}
                PreviewComponent={WordCloudPreview}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default WordCloudAdmin;
