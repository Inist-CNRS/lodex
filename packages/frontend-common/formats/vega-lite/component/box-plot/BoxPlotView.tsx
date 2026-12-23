import { Alert } from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import injectData from '../../../injectData';
import { useSizeObserver } from '../../../utils/chartsHooks';
import {
    convertSpecTemplate,
    VEGA_ACTIONS_WIDTH,
    VEGA_LITE_DATA_INJECT_TYPE_A,
} from '../../../utils/chartsUtils';
import { CustomActionVegaLite } from '../../../utils/components/vega-lite-component';
import { buildBoxPlotSpec, type BoxPlotOptions } from '../../models/BoxPlot';

export type BoxPlotArgs = BoxPlotOptions & {
    params?: {
        maxSize?: number;
        minValue?: number;
        maxValue?: number;
        orderBy?: string;
        filterBy?: string;
    };
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
};

export const BoxPlotView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    ...options
}: BoxPlotArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { ref, width } = useSizeObserver();
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      width - VEGA_ACTIONS_WIDTH,
                      width / 2,
                  )
                : buildBoxPlotSpec(options, translate, locale);
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const chartProps = {
        spec,
        data: { values: formatData ?? [] },
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
    };
    return (
        <div ref={ref}>
            <CustomActionVegaLite {...chartProps} />
        </div>
    );
};

export const BoxPlotPreview = ({
    dataset,
    ...args
}: BoxPlotArgs & { dataset: unknown }) => (
    <BoxPlotView
        {...args}
        formatData={(dataset as { values?: unknown })?.values}
    />
);

export default injectData(null, null, true)(BoxPlotView);
