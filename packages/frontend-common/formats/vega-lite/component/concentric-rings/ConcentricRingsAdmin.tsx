import {
    Checkbox,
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
import { ringDefaults, buildRingSpec } from '../../models/ConcentricRings';
import { RingsPreview, type RingArgs } from './ConcentricRingsView';
export const defaultArgs = {
    ...ringDefaults,
    params: { maxSize: 200, orderBy: 'value/desc' },
    innerField: null,
    outerField: null,
    advancedMode: false,
    advancedModeSpec: null,
};
const values = [
    { source: 'Open access', target: 'Gold', weight: 300 },
    { source: 'Open access', target: 'Green', weight: 200 },
    { source: 'Open access', target: 'Hybrid', weight: 150 },
    { source: 'Open access', target: 'Bronze', weight: 100 },
    { source: 'Closed access', target: 'Closed', weight: 250 },
];
const datasets = [
    { name: 'source / target / weight', total: values.length, values },
];
const ConcentricRingsAdmin = ({
    args = {},
    onChange,
    showMaxSize = true,
    showMinValue = true,
    showMaxValue = true,
}: {
    args?: RingArgs;
    onChange: (args: RingArgs) => void;
    showMaxSize?: boolean;
    showMinValue?: boolean;
    showMaxValue?: boolean;
}) => {
    const { translate, locale } = useTranslate();
    const o = { ...defaultArgs, ...args };
    const update = (patch: RingArgs) => onChange({ ...o, ...patch });
    const toggle = (
        key:
            | 'swap'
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
                key === 'tooltip' ? 'toggle_tooltip' : 'cr_' + key,
            )}
            control={
                <Checkbox
                    checked={o[key]}
                    onChange={(_, checked) =>
                        update(
                            key === 'swap'
                                ? {
                                      swap: checked,
                                      innerField: o.outerField,
                                      outerField: o.innerField,
                                  }
                                : { [key]: checked },
                        )
                    }
                />
            }
        />
    );
    const numberField = (
        key: 'diameter' | 'hole' | 'innerThickness' | 'fontSize' | 'minShare',
        min: number,
        max: number,
    ) => (
        <TextField
            key={key + '-' + o[key]}
            fullWidth
            type="number"
            label={translate('cr_' + key)}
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
                        {translate('cr_help')}
                    </Typography>
                    {toggle('swap')}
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
                                    buildRingSpec(o, translate, locale),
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
                                    label={translate('cr_centerText')}
                                    value={o.centerText}
                                    onChange={(e) =>
                                        update({ centerText: e.target.value })
                                    }
                                />
                            )}
                            {numberField('diameter', 200, 1800)}
                            {numberField('hole', 10, 75)}
                            {numberField('innerThickness', 15, 85)}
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
                            <Typography>
                                {translate('cr_innerColors')}
                            </Typography>
                            <ColorPickerParamsAdmin
                                colors={o.innerColors}
                                onChange={(innerColors) =>
                                    update({ innerColors })
                                }
                            />
                            <Typography>
                                {translate('cr_outerColors')}
                            </Typography>
                            <ColorPickerParamsAdmin
                                colors={o.outerColors}
                                onChange={(outerColors) =>
                                    update({ outerColors })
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
                    <Typography variant="body2">
                        {translate('cr_innerField')}
                    </Typography>
                    <FieldSelector
                        value={o.innerField}
                        onChange={(field) =>
                            update({ innerField: field || null })
                        }
                    />
                    <Typography variant="body2">
                        {translate('cr_outerField')}
                    </Typography>
                    <FieldSelector
                        value={o.outerField}
                        onChange={(field) =>
                            update({ outerField: field || null })
                        }
                    />
                </Stack>
            </FormatChartParamsFieldSet>
            <FormatFieldSetPreview
                args={o}
                datasets={datasets}
                PreviewComponent={RingsPreview}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};
export default ConcentricRingsAdmin;
