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
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import {
    combinedDefaults,
    buildCombinedSpec,
    statisticFields,
} from '../../models/CombinedChart';
import { CombinedPreview, type CombinedArgs } from './CombinedChartView';

export const defaultArgs = {
    ...combinedDefaults,
    params: { maxSize: 200, orderBy: '_id/asc' },
    aspectRatio: ASPECT_RATIO_16_9,
    fieldToFilter: null,
    advancedMode: false,
    advancedModeSpec: null,
};

const years = ['2019', '2020', '2021', '2022', '2023', '2024', '2025'];
const counts = [420, 510, 610, 580, 720, 780, 840];
const means = [1350, 1470, 1550, 1620, 1710, 1850, 1930];
const statRows = years.map((id, i) => ({
    id,
    count: counts[i],
    mean: means[i],
    sum: counts[i] * means[i],
    median: means[i] - 100,
    min: 0,
    max: means[i] + 2400,
    q1: means[i] - 350,
    q3: means[i] + 500,
    stdDev: 520,
    outlierCount: 6 + i,
}));
const seriesRows = years.flatMap((source, i) => [
    { source, target: 'A', weight: counts[i] },
    { source, target: 'B', weight: counts[i] - 150 + 20 * i },
]);
const datasets = [
    {
        name: 'group-and-statistics-with',
        total: statRows.length,
        values: statRows,
    },
    {
        name: 'source / target / weight',
        total: seriesRows.length,
        values: seriesRows,
    },
];

const CombinedChartAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMinValue = true,
    showMaxValue = true,
}: {
    args?: CombinedArgs;
    onChange: (args: CombinedArgs) => void;
    showMaxSize?: boolean;
    showMinValue?: boolean;
    showMaxValue?: boolean;
}) => {
    const { translate, locale } = useTranslate();
    const o = { ...defaultArgs, ...args };
    const update = (patch: CombinedArgs) => onChange({ ...o, ...patch });
    const toggle = (key: 'swap' | 'points' | 'legend' | 'tooltip') => (
        <FormControlLabel
            key={key}
            label={translate(
                key === 'tooltip' ? 'toggle_tooltip' : 'cc_' + key,
            )}
            control={
                <Checkbox
                    checked={o[key]}
                    onChange={(_, checked) => update({ [key]: checked })}
                />
            }
        />
    );
    const select = (
        key:
            | 'structure'
            | 'order'
            | 'missing'
            | 'firstMark'
            | 'secondMark'
            | 'axes',
        values: string[],
    ) => (
        <TextField
            select
            fullWidth
            label={translate('cc_' + key)}
            value={o[key]}
            onChange={(e) => update({ [key]: e.target.value })}
        >
            {values.map((value) => (
                <MenuItem key={value} value={value}>
                    {translate(
                        value === 'asc' || value === 'desc'
                            ? value
                            : 'cc_' + value,
                    )}
                </MenuItem>
            ))}
        </TextField>
    );
    const str = (
        key:
            | 'firstSeries'
            | 'secondSeries'
            | 'firstTitle'
            | 'secondTitle'
            | 'categoryTitle'
            | 'firstUnit'
            | 'secondUnit'
            | 'sharedTitle',
    ) => (
        <TextField
            key={key}
            fullWidth
            label={translate('cc_' + key)}
            value={o[key]}
            onChange={(e) => update({ [key]: e.target.value })}
        />
    );
    const indicator = (key: 'firstSeries' | 'secondSeries') =>
        o.structure === 'statistics' ? (
            <TextField
                select
                fullWidth
                label={translate('cc_' + key)}
                value={o[key]}
                onChange={(e) => update({ [key]: e.target.value })}
            >
                <MenuItem value="">{translate('cc_auto')}</MenuItem>
                {statisticFields.map((value) => (
                    <MenuItem key={value} value={value}>
                        {translate('cc_stat_' + value)}
                    </MenuItem>
                ))}
            </TextField>
        ) : (
            str(key)
        );
    const numberField = (
        key: 'barWidth' | 'lineWidth' | 'pointSize',
        min: number,
        max: number,
    ) => (
        <TextField
            key={key + '-' + o[key]}
            fullWidth
            type="number"
            label={translate('cc_' + key)}
            defaultValue={o[key]}
            inputProps={{ min, max, step: 1 }}
            onBlur={(e) => {
                const n = Number(e.target.value);
                if (
                    e.target.value !== '' &&
                    Number.isInteger(n) &&
                    n >= min &&
                    n <= max
                )
                    update({ [key]: n });
                else e.target.value = String(o[key]);
            }}
            onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
                    e.preventDefault();
                    e.target.blur();
                }
            }}
        />
    );
    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <RoutineParamsAdmin
                        params={o.params}
                        onChange={(params) => update({ params })}
                        showMaxSize={showMaxSize}
                        showMinValue={showMinValue}
                        showMaxValue={showMaxValue}
                        showOrderBy={false}
                    />
                    {select('structure', ['auto', 'statistics', 'series'])}
                    <Typography variant="body2">
                        {translate('cc_help')}
                    </Typography>
                    {indicator('firstSeries')}
                    {indicator('secondSeries')}
                    {o.structure !== 'statistics' && toggle('swap')}
                    {select('order', ['asc', 'desc', 'input'])}
                    {select('missing', ['gap', 'connect', 'zero'])}
                    <Typography variant="body2">
                        {translate('cc_missing_help')}
                    </Typography>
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
                                    buildCombinedSpec(
                                        o,
                                        {
                                            selected: [
                                                o.firstSeries ||
                                                    (o.structure === 'series'
                                                        ? 'A'
                                                        : 'count'),
                                                o.secondSeries ||
                                                    (o.structure === 'series'
                                                        ? 'B'
                                                        : 'mean'),
                                            ],
                                            stats: o.structure !== 'series',
                                        },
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
                            {select('firstMark', ['bar', 'line', 'point'])}
                            {select('secondMark', ['bar', 'line', 'point'])}
                            {select('axes', ['auto', 'shared', 'independent'])}
                            <Typography variant="body2">
                                {translate('cc_axes_help')}
                            </Typography>
                            {(o.firstMark === 'bar' ||
                                o.secondMark === 'bar') &&
                                numberField('barWidth', 10, 100)}
                            {(o.firstMark === 'line' ||
                                o.secondMark === 'line') && (
                                <>
                                    {numberField('lineWidth', 1, 10)}
                                    {toggle('points')}
                                </>
                            )}
                            {(o.points ||
                                o.firstMark === 'point' ||
                                o.secondMark === 'point') &&
                                numberField('pointSize', 5, 400)}
                            {(['firstColor', 'secondColor'] as const).map(
                                (key) => (
                                    <TextField
                                        key={key}
                                        fullWidth
                                        type="color"
                                        label={translate('cc_' + key)}
                                        value={o[key]}
                                        onChange={(e) =>
                                            update({ [key]: e.target.value })
                                        }
                                        InputLabelProps={{ shrink: true }}
                                    />
                                ),
                            )}
                            {str('categoryTitle')}
                            {str('firstTitle')}
                            {str('firstUnit')}
                            {str('secondTitle')}
                            {str('secondUnit')}
                            {o.axes !== 'independent' && str('sharedTitle')}
                            <ChartFontSizeField
                                label={translate('chart_axis_label_font_size')}
                                value={o.axisLabelFontSize}
                                onChange={(axisLabelFontSize) =>
                                    update({ axisLabelFontSize })
                                }
                            />
                            {toggle('legend')}
                            {o.legend && (
                                <ChartFontSizeField
                                    label={translate('chart_legend_font_size')}
                                    value={o.legendFontSize}
                                    onChange={(legendFontSize) =>
                                        update({ legendFontSize })
                                    }
                                />
                            )}
                            {toggle('tooltip')}
                        </>
                    )}
                    <FieldSelector
                        value={o.fieldToFilter}
                        onChange={(field) =>
                            update({ fieldToFilter: field || null })
                        }
                    />
                    <AspectRatioSelector
                        value={o.aspectRatio}
                        onChange={(value) =>
                            update({ aspectRatio: String(value) })
                        }
                    />
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={o}
                datasets={datasets}
                PreviewComponent={CombinedPreview}
            />
        </FormatGroupedFieldSet>
    );
};
export default CombinedChartAdmin;
