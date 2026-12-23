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
    barHeight,
    buildBarSpec,
    prepareBars,
    barDefaults,
} from '../../models/MultiBarChart';
export type BarArgs = Partial<typeof barDefaults> & {
    params?: RoutineParams;
    fieldToFilter?: string | null;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
    aspectRatio?: string;
};
const MultiBarChartView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    fieldToFilter,
    aspectRatio,
    ...args
}: BarArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { selectOne } = useSearchPaneContextOrDefault();
    const { ref, width } = useSizeObserver();
    const { swap, order, seriesOrder, mode = 'grouped' } = args;
    const prepared = useMemo(() => {
        try {
            return prepareBars(
                Array.isArray(formatData) ? formatData : [],
                { swap, order, seriesOrder, mode },
                locale,
            );
        } catch (error) {
            if (error instanceof RangeError && error.message === 'negative')
                return null;
            throw error;
        }
    }, [formatData, swap, order, seriesOrder, mode, locale]);
    if (!prepared?.length)
        return (
            <Alert severity="info">
                {translate(prepared ? 'mb_error' : 'mb_negative')}
            </Alert>
        );
    const custom = advancedMode && advancedModeSpec;
    const height = barHeight(args, prepared);
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      width - VEGA_ACTIONS_WIDTH,
                      width / 2,
                  )
                : { ...buildBarSpec(args, translate, locale), height };
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const props = {
        spec,
        data: { values: prepared },
        aspectRatio: custom || height === 'container' ? aspectRatio : undefined,
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
        onClick: fieldToFilter
            ? (datum?: { category?: string }) => {
                  if (datum?.category)
                      selectOne({
                          fieldName: fieldToFilter,
                          value: datum.category,
                      });
              }
            : undefined,
    };
    return (
        <div ref={ref}>
            <CustomActionVegaLite {...props} />
        </div>
    );
};
export const BarPreview = ({
    dataset,
    ...args
}: BarArgs & { dataset: unknown }) => (
    <MultiBarChartView
        {...args}
        fieldToFilter={null}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(MultiBarChartView);
