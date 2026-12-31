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
import { barDefaults, buildBarSpec } from '../../models/MultiBarChart';
import { BarPreview, type BarArgs } from './MultiBarChartView';

export const defaultArgs = {
    ...barDefaults,
    params: { maxSize: 200, orderBy: 'value/desc' },
    aspectRatio: ASPECT_RATIO_16_9,
    fieldToFilter: null,
    advancedMode: false,
    advancedModeSpec: null,
};
const years = ['2020', '2021', '2022', '2023', '2024', '2025'];
const values = [
    [623, 719, 645, 599, 492, 508],
    [305, 278, 281, 280, 201],
    [116, 190, 228, 201, 153],
    [35, 81, 78, 46, 38, 53],
    [null, 94, 79, 95, 78, 63],
].flatMap((weights, i) =>
    weights.flatMap((weight, j) =>
        weight === null
            ? []
            : [
                  {
                      source: [
                          'CNRS',
                          'INSERM',
                          'INRAE',
                          'Aix-Marseille Université',
                          'Institut Pasteur',
                      ][i],
                      target: years[j],
                      weight,
                  },
              ],
    ),
);
const datasets = [
    { name: 'source / target / weight', total: values.length, values },
];
type Props = {
    args?: BarArgs;
    onChange: (args: BarArgs) => void;
    showMaxSize?: boolean;
    showMaxValue?: boolean;
    showMinValue?: boolean;
};
const MultiBarChartAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMaxValue = true,
    showMinValue = true,
}: Props) => {
    const { translate, locale } = useTranslate();
    const options = { ...defaultArgs, ...args };
    const update = (patch: BarArgs) => onChange({ ...options, ...patch });
    const toggle = (key: 'swap' | 'labels' | 'tooltip') => (
        <FormControlLabel
            key={key}
            control={
                <Checkbox
                    checked={options[key]}
                    onChange={(_, checked) => update({ [key]: checked })}
                />
            }
            label={translate(
                key === 'tooltip' ? 'toggle_tooltip' : 'mb_' + key,
            )}
        />
    );
    const select = (
        key:
            | 'order'
            | 'seriesOrder'
            | 'mode'
            | 'direction'
            | 'legend'
            | 'sizing',
        choices: string[],
    ) => (
        <TextField
            select
            label={translate('mb_' + key)}
            value={options[key]}
            onChange={(e) => update({ [key]: e.target.value })}
        >
            {choices.map((choice) => (
                <MenuItem key={choice} value={choice}>
                    {translate(
                        ['asc', 'desc', 'horizontal', 'vertical'].includes(
                            choice,
                        )
                            ? choice
                            : 'mb_' + choice,
                    )}
                </MenuItem>
            ))}
        </TextField>
    );
    const numberField = (
        key: 'spacing' | 'height' | 'labelWidth',
        min: number,
        max: number,
    ) => (
        <TextField
            key={key + '-' + options[key]}
            type="number"
            label={translate('mb_' + key)}
            inputProps={{ min, max, step: 1 }}
            defaultValue={options[key]}
            onBlur={(event) => {
                const n = Number(event.target.value);
                if (
                    event.target.value !== '' &&
                    Number.isInteger(n) &&
                    n >= min &&
                    n <= max
                )
                    update({ [key]: n });
                else event.target.value = String(options[key]);
            }}
            onKeyDown={(event) => {
                if (
                    event.key === 'Enter' &&
                    event.target instanceof HTMLInputElement
                ) {
                    event.preventDefault();
                    event.target.blur();
                }
            }}
        />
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
                    <Typography variant="body2">
                        {translate('mb_help')}
                    </Typography>
                    {toggle('swap')}
                    {select('order', ['totalDesc', 'totalAsc', 'asc', 'desc'])}
                    {select('seriesOrder', ['asc', 'desc'])}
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
                                    buildBarSpec(options, translate, locale),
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
                            {select('mode', [
                                'grouped',
                                'stacked',
                                'normalized',
                            ])}
                            {select('direction', ['horizontal', 'vertical'])}
                            {select('legend', [
                                'top',
                                'bottom',
                                'left',
                                'right',
                                'none',
                            ])}
                            {options.legend !== 'none' && (
                                <ChartFontSizeField
                                    label={translate('chart_legend_font_size')}
                                    value={options.legendFontSize}
                                    defaultSize={options.fontSize}
                                    onChange={(legendFontSize) =>
                                        update({ legendFontSize })
                                    }
                                />
                            )}
                            {select('sizing', ['auto', 'fixed', 'ratio'])}
                            {options.sizing === 'fixed' &&
                                numberField('height', 100, 5000)}
                            <ChartFontSizeField
                                label={translate('chart_axis_label_font_size')}
                                value={options.axisLabelFontSize}
                                defaultSize={options.fontSize}
                                onChange={(axisLabelFontSize) =>
                                    update({ axisLabelFontSize })
                                }
                            />
                            {numberField('labelWidth', 40, 800)}
                            {numberField('spacing', 0, 90)}
                            {toggle('labels')}
                            {options.labels && (
                                <ChartFontSizeField
                                    label={translate('chart_value_font_size')}
                                    value={options.valueFontSize}
                                    defaultSize={options.fontSize}
                                    onChange={(valueFontSize) =>
                                        update({ valueFontSize })
                                    }
                                />
                            )}
                            {toggle('tooltip')}
                            {(
                                [
                                    'categoryTitle',
                                    'valueTitle',
                                    'seriesTitle',
                                ] as const
                            ).map((key) => (
                                <TextField
                                    key={key}
                                    label={translate('mb_' + key)}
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
                    {(options.sizing === 'ratio' || options.advancedMode) && (
                        <AspectRatioSelector
                            value={options.aspectRatio}
                            onChange={(value) =>
                                update({ aspectRatio: String(value) })
                            }
                        />
                    )}
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={options}
                datasets={datasets}
                PreviewComponent={BarPreview}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default MultiBarChartAdmin;
