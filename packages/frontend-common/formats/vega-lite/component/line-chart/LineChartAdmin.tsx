import {
    Checkbox,
    FormControlLabel,
    MenuItem,
    Stack,
    Switch,
    TextField,
    Typography,
} from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import { FieldSelector } from '../../../../fields/form/FieldSelector';
import { ASPECT_RATIO_16_9 } from '../../../utils/aspectRatio';
import ChartFontSizeField from '../../../utils/components/admin/ChartFontSizeField';
import AspectRatioSelector from '../../../utils/components/admin/AspectRatioSelector';
import ColorPickerParamsAdmin from '../../../utils/components/admin/ColorPickerParamsAdmin';
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import { lineDefaults, buildLineChartSpec } from '../../models/LineChart';
import { LinePreview, type LineArgs } from './LineChartView';

export const defaultArgs = {
    ...lineDefaults,
    params: { maxSize: 200, orderBy: '_id/asc' },
    aspectRatio: ASPECT_RATIO_16_9,
    fieldToFilter: null,
    advancedMode: false,
    advancedModeSpec: null,
};
const years = ['2020', '2021', '2022', '2024', '2025'];
const datasets = [
    {
        name: 'source / target / weight',
        total: 10,
        values: years.flatMap((source, i) => [
            { source, target: 'A', weight: [12, 19, 15, 28, 34][i] },
            { source, target: 'B', weight: [8, 14, 18, 11, 21][i] },
        ]),
    },
    {
        name: '_id / value',
        total: 5,
        values: years.map((_id, i) => ({
            _id,
            value: [20, 33, 33, 39, 55][i],
        })),
    },
];
type Props = {
    args?: LineArgs;
    onChange: (args: LineArgs) => void;
    showMaxSize?: boolean;
    showMaxValue?: boolean;
    showMinValue?: boolean;
};
const LineChartAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMaxValue = true,
    showMinValue = true,
}: Props) => {
    const { translate, locale } = useTranslate();
    const options = { ...defaultArgs, ...args };
    const update = (patch: LineArgs) => onChange({ ...options, ...patch });
    const toggle = (key: 'swap' | 'points' | 'area' | 'legend' | 'tooltip') => (
        <FormControlLabel
            key={key}
            control={
                <Checkbox
                    checked={options[key]}
                    onChange={(_, checked) => update({ [key]: checked })}
                />
            }
            label={translate(
                key === 'tooltip' ? 'toggle_tooltip' : 'lc_' + key,
            )}
        />
    );
    const select = (
        key: 'order' | 'missing' | 'interpolation',
        choices: string[],
    ) => (
        <TextField
            select
            label={translate('lc_' + key)}
            value={options[key]}
            onChange={(e) => update({ [key]: e.target.value })}
        >
            {choices.map((choice) => (
                <MenuItem key={choice} value={choice}>
                    {translate(
                        ['asc', 'desc'].includes(choice)
                            ? choice
                            : 'lc_' + choice,
                    )}
                </MenuItem>
            ))}
        </TextField>
    );
    const range = (
        key: 'opacity' | 'width' | 'size',
        min: number,
        max: number,
    ) => (
        <label>
            {translate('lc_' + key)} ({options[key]})
            <input
                type="range"
                min={min}
                max={max}
                style={{ width: '100%' }}
                value={options[key]}
                onChange={(e) => update({ [key]: Number(e.target.value) })}
            />
        </label>
    );
    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <RoutineParamsAdmin
                        params={options.params}
                        onChange={(params) => update({ params })}
                        showMaxSize={showMaxSize}
                        showMinValue={showMinValue}
                        showMaxValue={showMaxValue}
                        showOrderBy={false}
                    />
                    {toggle('swap')}
                    {select('order', ['asc', 'desc', 'input'])}
                    {select('missing', ['connect', 'gap', 'zero'])}
                    {options.missing !== 'connect' && (
                        <Typography variant="body2">
                            {translate('lc_missing_help')}
                        </Typography>
                    )}
                </Stack>
            </FormatDataParamsFieldSet>
            <FormatChartParamsFieldSet defaultExpanded>
                <Stack spacing={2} sx={{ width: '100%' }}>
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
                                    buildLineChartSpec(
                                        options,
                                        true,
                                        translate,
                                        locale,
                                    ),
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
                            {toggle('area')}
                            {options.area && range('opacity', 0, 100)}
                            {toggle('points')}
                            {options.points && range('size', 5, 300)}
                            {select('interpolation', [
                                'linear',
                                'monotone',
                                'step',
                            ])}
                            {range('width', 1, 10)}
                            <ChartFontSizeField
                                label={translate('chart_axis_label_font_size')}
                                value={options.axisLabelFontSize}
                                onChange={(axisLabelFontSize) =>
                                    update({ axisLabelFontSize })
                                }
                            />
                            {toggle('legend')}
                            {options.legend && (
                                <ChartFontSizeField
                                    label={translate('chart_legend_font_size')}
                                    value={options.legendFontSize}
                                    onChange={(legendFontSize) =>
                                        update({ legendFontSize })
                                    }
                                />
                            )}
                            {toggle('tooltip')}
                            {(['x', 'y', 'series'] as const).map((key) => (
                                <TextField
                                    key={key}
                                    label={translate('lc_' + key)}
                                    value={options[key]}
                                    onChange={(e) =>
                                        update({ [key]: e.target.value })
                                    }
                                />
                            ))}
                            <ColorPickerParamsAdmin
                                colors={options.colors}
                                onChange={(colors) => update({ colors })}
                            />
                        </>
                    )}
                    <FieldSelector
                        value={options.fieldToFilter}
                        onChange={(field) =>
                            update({ fieldToFilter: field || null })
                        }
                    />
                    <AspectRatioSelector
                        value={options.aspectRatio}
                        onChange={(value) =>
                            update({ aspectRatio: String(value) })
                        }
                    />
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={options}
                datasets={datasets}
                PreviewComponent={LinePreview}
            />
        </FormatGroupedFieldSet>
    );
};
export default LineChartAdmin;
