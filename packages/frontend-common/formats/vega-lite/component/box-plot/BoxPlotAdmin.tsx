import {
    Checkbox,
    FormControlLabel,
    FormGroup,
    MenuItem,
    Stack,
    Switch,
    TextField,
} from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import ChartFontSizeField from '../../../utils/components/admin/ChartFontSizeField';
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import { buildBoxPlotSpec } from '../../models/BoxPlot';
import { BoxPlotPreview, type BoxPlotArgs } from './BoxPlotView';

export const defaultArgs = {
    params: { maxSize: 10, orderBy: 'median/desc', filterBy: 'count' },
    flipAxis: false,
    showMean: true,
    showOutliers: false,
    tooltip: true,
    color: '#93c5fd',
    categoryTitle: '',
    valueTitle: '',
    advancedMode: false,
    advancedModeSpec: null,
};

const datasets = [
    {
        name: 'group-and-statistics-with',
        total: 2,
        values: [
            {
                id: 'A',
                count: 9,
                min: 2,
                q1: 4,
                median: 6,
                q3: 8,
                max: 20,
                mean: 7.11,
                stdDev: 5.09,
                lowerWhisker: 2,
                upperWhisker: 9,
                outliers: [20],
                outlierCount: 1,
            },
            {
                id: 'B',
                count: 5,
                min: 1,
                q1: 2,
                median: 3,
                q3: 4,
                max: 5,
                mean: 3,
                stdDev: 1.41,
                lowerWhisker: 1,
                upperWhisker: 5,
                outliers: [],
                outlierCount: 0,
            },
        ],
    },
];
const statistics = [
    'median',
    'mean',
    'count',
    'min',
    'q1',
    'q3',
    'max',
    'stdDev',
    'outlierCount',
];

type Props = {
    args?: BoxPlotArgs;
    onChange: (args: BoxPlotArgs) => void;
    showMaxSize?: boolean;
    showMinValue?: boolean;
    showMaxValue?: boolean;
    showOrderBy?: boolean;
};

const BoxPlotAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMaxValue = true,
    showMinValue = true,
    showOrderBy = true,
}: Props) => {
    const { translate, locale } = useTranslate();
    const params = { ...defaultArgs.params, ...args.params };
    const options = { ...defaultArgs, ...args, params };
    const update = (patch: BoxPlotArgs) => onChange({ ...options, ...patch });
    const [field, direction] = params.orderBy.split('/');
    const choices = statistics.map((key) => (
        <MenuItem key={key} value={key}>
            {translate('boxplot_' + key)}
        </MenuItem>
    ));
    const toggle = (
        key: 'flipAxis' | 'showMean' | 'showOutliers' | 'tooltip',
        label: string,
    ) => (
        <FormControlLabel
            control={
                <Checkbox
                    checked={options[key]}
                    onChange={(_, checked) => update({ [key]: checked })}
                />
            }
            label={translate(label)}
        />
    );
    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <Stack spacing={2} sx={{ width: '100%' }}>
                    <RoutineParamsAdmin
                        params={params}
                        onChange={(next) =>
                            update({ params: { ...params, ...next } })
                        }
                        showMaxSize={showMaxSize}
                        showMinValue={showMinValue}
                        showMaxValue={showMaxValue}
                        showOrderBy={false}
                    />
                    {(showMinValue || showMaxValue) && (
                        <TextField
                            select
                            label={translate('boxplot_filter')}
                            value={params.filterBy}
                            onChange={(e) =>
                                update({
                                    params: {
                                        ...params,
                                        filterBy: e.target.value,
                                    },
                                })
                            }
                        >
                            {choices}
                        </TextField>
                    )}
                    {showOrderBy && (
                        <Stack direction="row" spacing={1}>
                            <TextField
                                fullWidth
                                select
                                label={translate('order_by')}
                                value={field}
                                onChange={(e) =>
                                    update({
                                        params: {
                                            ...params,
                                            orderBy:
                                                e.target.value +
                                                '/' +
                                                direction,
                                        },
                                    })
                                }
                            >
                                <MenuItem value="_id">
                                    {translate('boxplot_id')}
                                </MenuItem>
                                {choices}
                            </TextField>
                            <TextField
                                fullWidth
                                select
                                value={direction}
                                onChange={(e) =>
                                    update({
                                        params: {
                                            ...params,
                                            orderBy:
                                                field + '/' + e.target.value,
                                        },
                                    })
                                }
                            >
                                {['asc', 'desc'].map((key) => (
                                    <MenuItem key={key} value={key}>
                                        {translate(key)}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Stack>
                    )}
                </Stack>
            </FormatDataParamsFieldSet>
            <FormatChartParamsFieldSet defaultExpanded>
                <FormGroup sx={{ width: '100%' }}>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={options.advancedMode}
                                onChange={(_, advancedMode) =>
                                    update({ advancedMode })
                                }
                            />
                        }
                        label={translate('advancedMode')}
                    />
                </FormGroup>
                {options.advancedMode ? (
                    <VegaAdvancedMode
                        value={
                            options.advancedModeSpec ??
                            JSON.stringify(
                                buildBoxPlotSpec(options, translate, locale),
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
                    <Stack spacing={2} sx={{ width: '100%' }}>
                        {toggle('flipAxis', 'flip_axis')}
                        <ChartFontSizeField
                            label={translate('chart_axis_label_font_size')}
                            value={options.axisLabelFontSize}
                            defaultSize={12}
                            onChange={(axisLabelFontSize) =>
                                update({ axisLabelFontSize })
                            }
                        />
                        {toggle('showMean', 'boxplot_show_mean')}
                        {toggle('showOutliers', 'boxplot_show_outliers')}
                        {toggle('tooltip', 'toggle_tooltip')}
                        <TextField
                            type="color"
                            label={translate('boxplot_color')}
                            value={options.color}
                            onChange={(e) => update({ color: e.target.value })}
                        />
                        <TextField
                            label={translate('boxplot_category_title')}
                            value={options.categoryTitle}
                            onChange={(e) =>
                                update({ categoryTitle: e.target.value })
                            }
                        />
                        <TextField
                            label={translate('boxplot_value_title')}
                            value={options.valueTitle}
                            onChange={(e) =>
                                update({ valueTitle: e.target.value })
                            }
                        />
                    </Stack>
                )}
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={options}
                PreviewComponent={BoxPlotPreview}
                datasets={datasets}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default BoxPlotAdmin;
