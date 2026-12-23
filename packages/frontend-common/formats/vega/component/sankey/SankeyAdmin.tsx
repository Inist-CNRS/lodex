import { useState } from 'react';
import {
    Checkbox,
    FormControlLabel,
    Stack,
    Switch,
    TextField,
    Typography,
} from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import ColorPickerParamsAdmin from '../../../utils/components/admin/ColorPickerParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import {
    buildSankeySpec,
    defaultArgs,
    type SankeyArgs,
} from '../../models/Sankey';
import { SankeyPreview } from './SankeyView';

export { defaultArgs };
const node = (id: string[], value: number, documentCount: number) => ({
    id,
    parent: id.length > 1 ? id.slice(0, -1) : null,
    label: id.at(-1),
    level: id.length - 1,
    value,
    documentCount,
});
const datasets = [
    {
        name: 'hierarchical-paths-by',
        total: 8,
        values: [
            node(['A'], 80, 65),
            node(['B'], 40, 35),
            node(['A', 'A1'], 50, 42),
            node(['A', 'A2'], 30, 29),
            node(['B', 'B1'], 40, 35),
            node(['A', 'A1', 'X'], 50, 42),
            node(['A', 'A2', 'Y'], 30, 29),
            node(['B', 'B1', 'X'], 40, 35),
        ],
    },
];

const SankeyAdmin = ({
    args = {},
    onChange,
}: {
    args?: SankeyArgs;
    onChange: (args: SankeyArgs) => void;
}) => {
    const { translate } = useTranslate();
    const options = { ...defaultArgs, ...args };
    const update = (patch: SankeyArgs) => onChange({ ...options, ...patch });
    const [emptyField, setEmptyField] = useState<keyof SankeyArgs | null>(null);
    const numberField = (
        key:
            | 'maxLevels'
            | 'minOccurrences'
            | 'maxNodes'
            | 'nodeWidth'
            | 'nodeGap'
            | 'fontSize'
            | 'flowOpacity',
        min: number,
        max?: number,
    ) => (
        <TextField
            type="number"
            label={translate('sankey_' + key)}
            value={emptyField === key ? '' : options[key]}
            onFocus={(event) => event.target.select()}
            inputProps={{ min, max, step: 1 }}
            onChange={(event) => {
                const value = event.target.value;
                setEmptyField(value === '' ? key : null);
                if (value !== '') update({ [key]: Math.trunc(Number(value)) });
            }}
            onBlur={(event) => {
                const value = Math.max(
                    min,
                    Math.min(
                        max ?? Infinity,
                        Math.trunc(Number(event.target.value)),
                    ),
                );
                setEmptyField(null);
                event.target.value = String(value);
                update({ [key]: value });
            }}
        />
    );
    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    {numberField('maxLevels', 0)}
                    {numberField('minOccurrences', 1)}
                    {numberField('maxNodes', 0)}
                    <Typography variant="body2">
                        {translate('sankey_limitsHelp')}
                    </Typography>
                </Stack>
            </FormatDataParamsFieldSet>
            <FormatChartParamsFieldSet defaultExpanded>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <Typography variant="body2">
                        {translate('sankey_help')}
                    </Typography>
                    <FormControlLabel
                        label={translate('advancedMode')}
                        control={
                            <Switch
                                checked={options.advancedMode}
                                onChange={(_, advancedMode) =>
                                    update({ advancedMode })
                                }
                            />
                        }
                    />
                    {options.advancedMode ? (
                        <VegaAdvancedMode
                            value={
                                options.advancedModeSpec ??
                                JSON.stringify(
                                    buildSankeySpec(options, translate),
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
                            <TextField
                                label={translate('sankey_titles')}
                                value={options.levelTitles}
                                onChange={(e) =>
                                    update({ levelTitles: e.target.value })
                                }
                            />
                            <TextField
                                type="number"
                                label={translate('sankey_height')}
                                value={options.height || ''}
                                inputProps={{ min: 200, max: 5000 }}
                                onChange={(e) =>
                                    update({ height: Number(e.target.value) })
                                }
                            />
                            <FormControlLabel
                                label={translate('sankey_centered')}
                                control={
                                    <Checkbox
                                        checked={options.centered}
                                        onChange={(_, centered) =>
                                            update({ centered })
                                        }
                                    />
                                }
                            />
                            {numberField('fontSize', 6, 40)}
                            {numberField('nodeWidth', 1, 80)}
                            {numberField('nodeGap', 0, 50)}
                            {numberField('flowOpacity', 0, 100)}
                            {(['labels', 'legend', 'tooltip'] as const).map(
                                (key) => (
                                    <FormControlLabel
                                        key={key}
                                        label={translate(
                                            key === 'tooltip'
                                                ? 'toggle_tooltip'
                                                : 'sankey_' + key,
                                        )}
                                        control={
                                            <Checkbox
                                                checked={options[key]}
                                                onChange={(_, checked) =>
                                                    update({ [key]: checked })
                                                }
                                            />
                                        }
                                    />
                                ),
                            )}
                            <ColorPickerParamsAdmin
                                colors={options.colors}
                                onChange={(colors) => update({ colors })}
                            />
                        </>
                    )}
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={options}
                datasets={datasets}
                PreviewComponent={SankeyPreview}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default SankeyAdmin;
