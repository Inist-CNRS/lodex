import { Alert } from '@mui/material';
import { useMemo } from 'react';
import { useTranslate } from '../../../../i18n/I18NContext';
import { useSearchPaneContextOrDefault } from '../../../../search/useSearchPaneContext';
import injectData from '../../../injectData';
import { useSizeObserver } from '../../../utils/chartsHooks';
import {
    convertSpecTemplate,
    VEGA_ACTIONS_WIDTH,
    VEGA_LITE_DATA_INJECT_TYPE_A,
} from '../../../utils/chartsUtils';
import { CustomActionVegaLite } from '../../../utils/components/vega-lite-component';
import type { RoutineParams } from '../../../utils/components/admin/RoutineParamsAdmin';
import {
    buildLineChartSpec,
    prepareLineData,
    lineDefaults,
} from '../../models/LineChart';
export type LineArgs = Partial<typeof lineDefaults> & {
    params?: RoutineParams;
    fieldToFilter?: string | null;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
    aspectRatio?: string;
};
const LineChartView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    fieldToFilter,
    aspectRatio,
    ...args
}: LineArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { selectOne } = useSearchPaneContextOrDefault();
    const { ref, width } = useSizeObserver();
    const { swap, order, missing } = args;
    const prepared = useMemo(() => {
        try {
            return prepareLineData(
                Array.isArray(formatData) ? formatData : [],
                { swap, order, missing },
            );
        } catch {
            return null;
        }
    }, [formatData, swap, order, missing]);
    if (!prepared)
        return <Alert severity="warning">{translate('lc_large')}</Alert>;
    if (!prepared.values.length)
        return <Alert severity="info">{translate('lc_error')}</Alert>;
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      width - VEGA_ACTIONS_WIDTH,
                      width / 2,
                  )
                : buildLineChartSpec(
                      args,
                      prepared.multiple,
                      translate,
                      locale,
                  );
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const props = {
        spec,
        data: { values: prepared.values },
        aspectRatio,
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
        onClick: fieldToFilter
            ? (datum?: { _id?: string; imputed?: boolean }) => {
                  if (datum?._id && !datum.imputed)
                      selectOne({ fieldName: fieldToFilter, value: datum._id });
              }
            : undefined,
    };
    return (
        <div ref={ref}>
            <CustomActionVegaLite {...props} />
        </div>
    );
};
export const LinePreview = ({
    dataset,
    ...args
}: LineArgs & { dataset: unknown }) => (
    <LineChartView
        {...args}
        fieldToFilter={null}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(LineChartView);
