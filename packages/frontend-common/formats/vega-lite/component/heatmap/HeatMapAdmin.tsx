import { Checkbox, FormControlLabel, FormGroup, Switch } from '@mui/material';
import { schemeOrRd } from 'd3-scale-chromatic';
import { useCallback, useMemo, type ChangeEvent } from 'react';

import { GradientSchemeSelector } from '../../../../components/ColorSchemeSelector';
import { FieldSelector } from '../../../../fields/form/FieldSelector';
import { useTranslate } from '../../../../i18n/I18NContext';
import { ASPECT_RATIO_1_1, type AspectRatio } from '../../../utils/aspectRatio';
import { lodexOrderToIdOrder } from '../../../utils/chartsUtils';
import ChartFontSizeField from '../../../utils/components/admin/ChartFontSizeField';
import AspectRatioSelector from '../../../utils/components/admin/AspectRatioSelector';
import RoutineParamsAdmin from '../../../utils/components/admin/RoutineParamsAdmin';
import VegaAdvancedMode from '../../../utils/components/admin/VegaAdvancedMode';
import VegaToolTips from '../../../utils/components/admin/VegaToolTips';
import VegaFieldPreview from '../../../utils/components/field-set/FormatFieldSetPreview';
import {
    FormatChartParamsFieldSet,
    FormatDataParamsFieldSet,
} from '../../../utils/components/field-set/FormatFieldSets';
import FormatGroupedFieldSet from '../../../utils/components/field-set/FormatGroupedFieldSet';
import { StandardSourceTargetWeight } from '../../../utils/dataSet';
import { buildHeatMapSpec } from '../../models/HeatMap';
import { HeatMapAdminView } from './HeatMapView';

export const defaultArgs = {
    params: {
        maxSize: 200,
        orderBy: 'value/asc',
    },
    advancedMode: false,
    advancedModeSpec: null,
    colorScheme: schemeOrRd[9],
    flipAxis: false,
    tooltip: false,
    tooltipSource: 'Source',
    tooltipTarget: 'Target',
    tooltipWeight: 'Weight',
    aspectRatio: ASPECT_RATIO_1_1,
    fieldToFilter: null,
};

type HeatMapParams = {
    maxSize?: number;
    maxValue?: number;
    minValue?: number;
    orderBy?: string;
};

type HeatMapArgs = {
    params: HeatMapParams;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
    colorScheme: readonly string[];
    flipAxis?: boolean;
    axisLabelFontSize?: number;
    valueFontSize?: number;
    tooltip: boolean;
    tooltipSource: string;
    tooltipTarget: string;
    tooltipWeight?: string;
    aspectRatio: AspectRatio;
    fieldToFilterSource?: string | null;
    fieldToFilterTarget?: string | null;
};

type HeatMapAdminProps = {
    args?: HeatMapArgs;
    onChange: (args: HeatMapArgs) => void;
    showMaxSize: boolean;
    showMaxValue: boolean;
    showMinValue: boolean;
    showOrderBy: boolean;
};

const HeatMapAdmin = ({
    args = defaultArgs,
    onChange,
    showMaxSize = true,
    showMaxValue = true,
    showMinValue = true,
    showOrderBy = true,
}: HeatMapAdminProps) => {
    const { translate } = useTranslate();

    const {
        advancedMode,
        advancedModeSpec,
        params,
        colorScheme,
        flipAxis,
        axisLabelFontSize,
        valueFontSize,
        tooltip,
        tooltipSource,
        tooltipTarget,
        tooltipWeight,
        aspectRatio,
        fieldToFilterSource,
        fieldToFilterTarget,
    } = args;

    const spec = useMemo(() => {
        if (!advancedMode) {
            return null;
        }

        if (advancedModeSpec !== null) {
            return advancedModeSpec;
        }

        return JSON.stringify(
            buildHeatMapSpec({
                colors: colorScheme as string[],
                tooltip: {
                    toggle: tooltip,
                    sourceTitle: tooltipSource,
                    targetTitle: tooltipTarget,
                    weightTitle: tooltipWeight,
                },
                flip: !!flipAxis,
                axisLabelFontSize,
                valueFontSize,
                orderBy: lodexOrderToIdOrder(params.orderBy || ''),
                selectionEnabled:
                    !!fieldToFilterSource || !!fieldToFilterTarget,
            }),
            null,
            2,
        );
    }, [
        advancedMode,
        advancedModeSpec,
        colorScheme,
        fieldToFilterSource,
        fieldToFilterTarget,
        flipAxis,
        axisLabelFontSize,
        valueFontSize,
        params.orderBy,
        tooltip,
        tooltipSource,
        tooltipTarget,
        tooltipWeight,
    ]);

    const toggleAdvancedMode = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({
                ...args,
                advancedMode: event.target.checked,
            });
        },
        [onChange, args],
    );

    const handleAdvancedModeSpec = useCallback(
        (newSpec: string) => {
            onChange({
                ...args,
                advancedModeSpec: newSpec,
            });
        },
        [onChange, args],
    );

    const clearAdvancedModeSpec = useCallback(() => {
        onChange({
            ...args,
            advancedModeSpec: null,
        });
    }, [onChange, args]);

    const handleParams = useCallback(
        (params: HeatMapParams) => {
            onChange({
                ...args,
                params,
            });
        },
        [onChange, args],
    );

    const handleColorSchemeChange = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({
                ...args,
                colorScheme: event.target.value.split(','),
            });
        },
        [onChange, args],
    );

    const toggleFlipAxis = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            onChange({
                ...args,
                flipAxis: event.target.checked,
            });
        },
        [onChange, args],
    );

    const toggleTooltip = useCallback(
        (tooltip: boolean) => {
            onChange({
                ...args,
                tooltip,
            });
        },
        [onChange, args],
    );

    const handleTooltipSource = useCallback(
        (tooltipSource: string) => {
            onChange({
                ...args,
                tooltipSource,
            });
        },
        [onChange, args],
    );

    const handleTooltipTarget = useCallback(
        (tooltipTarget: string) => {
            onChange({
                ...args,
                tooltipTarget,
            });
        },
        [onChange, args],
    );

    const handleTooltipWeight = useCallback(
        (tooltipWeight: string) => {
            onChange({
                ...args,
                tooltipWeight,
            });
        },
        [onChange, args],
    );

    const handleAspectRatio = useCallback(
        (value: AspectRatio) => {
            onChange({
                ...args,
                aspectRatio: value,
            });
        },
        [onChange, args],
    );

    return (
        <FormatGroupedFieldSet>
            <FormatDataParamsFieldSet>
                <RoutineParamsAdmin
                    params={params || defaultArgs.params}
                    onChange={handleParams}
                    showMaxSize={showMaxSize}
                    showMaxValue={showMaxValue}
                    showMinValue={showMinValue}
                    showOrderBy={showOrderBy}
                />
            </FormatDataParamsFieldSet>
            <FormatChartParamsFieldSet defaultExpanded>
                <FieldSelector
                    label={translate('field_to_filter_column')}
                    value={fieldToFilterSource ?? null}
                    onChange={(fieldToFilter) =>
                        onChange({
                            ...args,
                            fieldToFilterSource: fieldToFilter || null,
                        })
                    }
                />
                <FieldSelector
                    label={translate('field_to_filter_row')}
                    value={fieldToFilterTarget ?? null}
                    onChange={(fieldToFilter) =>
                        onChange({
                            ...args,
                            fieldToFilterTarget: fieldToFilter || null,
                        })
                    }
                />
                <FormGroup>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={advancedMode}
                                onChange={toggleAdvancedMode}
                            />
                        }
                        label={translate('advancedMode')}
                    />
                </FormGroup>
                {advancedMode ? (
                    <VegaAdvancedMode
                        value={spec}
                        onClear={clearAdvancedModeSpec}
                        onChange={handleAdvancedModeSpec}
                    />
                ) : (
                    <>
                        <VegaToolTips
                            checked={tooltip}
                            onChange={toggleTooltip}
                            onCategoryTitleChange={handleTooltipSource}
                            categoryTitle={tooltipSource}
                            onValueTitleChange={handleTooltipTarget}
                            valueTitle={tooltipTarget}
                            thirdValue={true}
                            onThirdValueChange={handleTooltipWeight}
                            thirdValueTitle={tooltipWeight}
                        />
                        <GradientSchemeSelector
                            label={translate('color_scheme')}
                            onChange={handleColorSchemeChange}
                            value={colorScheme}
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    onChange={toggleFlipAxis}
                                    checked={flipAxis}
                                />
                            }
                            label={translate('flip_axis')}
                        />
                        <ChartFontSizeField
                            label={translate('chart_axis_label_font_size')}
                            value={axisLabelFontSize}
                            defaultSize={12}
                            onChange={(axisLabelFontSize) =>
                                onChange({ ...args, axisLabelFontSize })
                            }
                        />
                        <ChartFontSizeField
                            label={translate('chart_value_font_size')}
                            value={valueFontSize}
                            defaultSize={9}
                            onChange={(valueFontSize) =>
                                onChange({ ...args, valueFontSize })
                            }
                        />
                    </>
                )}
                <AspectRatioSelector
                    value={aspectRatio}
                    onChange={handleAspectRatio}
                />
            </FormatChartParamsFieldSet>
            <VegaFieldPreview
                args={args}
                // @ts-expect-error TS2322
                PreviewComponent={HeatMapAdminView}
                datasets={[StandardSourceTargetWeight]}
                showDatasetsSelector={false}
            />
        </FormatGroupedFieldSet>
    );
};

export default HeatMapAdmin;
