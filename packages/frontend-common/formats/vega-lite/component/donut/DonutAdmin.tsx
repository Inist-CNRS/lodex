import {
    Checkbox,
    MenuItem,
    FormControlLabel,
    Stack,
    Switch,
    TextField,
    Typography,
} from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import { FieldSelector } from '../../../../fields/form/FieldSelector';
import ChartFontSizeField from '../../../utils/components/admin/ChartFontSizeField';
import ColorPickerParamsAdmin from '../../../utils/components/admin/ColorPickerParamsAdmin';
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import FormatFieldSetPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import { donutDefaults, buildDonutSpec } from '../../models/Donut';
import { DonutPreview, type DonutArgs } from './DonutView';
export const defaultArgs = {
    ...donutDefaults,
    params: { maxSize: 200, orderBy: 'value/desc' },
    fieldToFilter: null,
    advancedMode: false,
    advancedModeSpec: null,
};
const values = [
    { id: 'Green', value: 366 },
    { id: 'Gold', value: 88 },
    { id: 'Diamond', value: 69 },
    { id: 'Hybrid', value: 48 },
    { id: 'Bronze', value: 41 },
    { id: 'Closed', value: 388 },
];
const datasets = [{ name: 'id / value', total: values.length, values }];
const DonutAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMinValue = true,
    showMaxValue = true,
}: {
    args?: DonutArgs;
    onChange: (args: DonutArgs) => void;
    showMaxSize?: boolean;
    showMinValue?: boolean;
    showMaxValue?: boolean;
}) => {
    const { translate, locale } = useTranslate();
    const o = { ...defaultArgs, ...args };
    const update = (patch: DonutArgs) => onChange({ ...o, ...patch });
    const toggle = (
        key:
            | 'labels'
            | 'values'
            | 'percentages'
            | 'center'
            | 'legend'
            | 'tooltip',
    ) => (
        <FormControlLabel
            key={key}
            label={translate(
                key === 'tooltip' ? 'toggle_tooltip' : 'dn_' + key,
            )}
            control={
                <Checkbox
                    checked={o[key]}
                    onChange={(_, checked) => update({ [key]: checked })}
                />
            }
        />
    );
    const numberField = (
        key: 'diameter' | 'hole' | 'fontSize' | 'minShare',
        min: number,
        max: number,
    ) => (
        <TextField
            key={key + '-' + o[key]}
            fullWidth
            type="number"
            label={translate('dn_' + key)}
            inputProps={{ min, max, step: 1 }}
            defaultValue={o[key]}
            onBlur={(event) => {
                const n = Number(event.target.value);
                if (
                    event.target.value !== '' &&
                    Number.isInteger(n) &&
                    n >= min &&
                    n <= max
                )
                    update({ [key]: n });
                else event.target.value = String(o[key]);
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
                        params={o.params}
                        onChange={(params) => update({ params })}
                        showMaxSize={showMaxSize}
                        showMinValue={showMinValue}
                        showMaxValue={showMaxValue}
                        showOrderBy={false}
                    />
                    <Typography variant="body2">
                        {translate('dn_help')}
                    </Typography>
                    <TextField
                        select
                        label={translate('dn_order')}
                        value={o.order}
                        onChange={(e) => update({ order: e.target.value })}
                    >
                        {['valueDesc', 'valueAsc', 'asc', 'desc'].map(
                            (order) => (
                                <MenuItem key={order} value={order}>
                                    {translate(
                                        order === 'asc' || order === 'desc'
                                            ? order
                                            : 'dn_' + order,
                                    )}
                                </MenuItem>
                            ),
                        )}
                    </TextField>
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
                                    buildDonutSpec(o, translate, locale),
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
                            {toggle('labels')}
                            {toggle('values')}
                            {toggle('percentages')}
                            {toggle('center')}
                            {o.center && (
                                <TextField
                                    label={translate('dn_centerText')}
                                    value={o.centerText}
                                    onChange={(e) =>
                                        update({ centerText: e.target.value })
                                    }
                                />
                            )}
                            {numberField('diameter', 200, 1800)}
                            {numberField('hole', 10, 75)}
                            {(o.labels || o.values || o.percentages) &&
                                numberField('fontSize', 8, 28)}
                            {o.center && (
                                <ChartFontSizeField
                                    label={translate(
                                        'chart_center_value_font_size',
                                    )}
                                    value={o.centerValueFontSize}
                                    defaultSize={Number(
                                        (o.fontSize * 1.6).toFixed(1),
                                    )}
                                    onChange={(centerValueFontSize) =>
                                        update({ centerValueFontSize })
                                    }
                                />
                            )}
                            {o.center && o.centerText && (
                                <ChartFontSizeField
                                    label={translate(
                                        'chart_center_text_font_size',
                                    )}
                                    value={o.centerTextFontSize}
                                    defaultSize={o.fontSize}
                                    onChange={(centerTextFontSize) =>
                                        update({ centerTextFontSize })
                                    }
                                />
                            )}
                            {numberField('minShare', 0, 100)}
                            <TextField
                                select
                                label={translate('dn_position')}
                                value={o.position}
                                onChange={(e) =>
                                    update({ position: e.target.value })
                                }
                            >
                                {['inside', 'outside'].map((position) => (
                                    <MenuItem key={position} value={position}>
                                        {translate('dn_' + position)}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <ColorPickerParamsAdmin
                                colors={o.colors}
                                onChange={(colors) => update({ colors })}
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
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={o}
                datasets={datasets}
                PreviewComponent={DonutPreview}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default DonutAdmin;
