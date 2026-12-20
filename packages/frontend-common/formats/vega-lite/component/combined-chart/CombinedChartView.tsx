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
    buildCombinedSpec,
    prepareCombined,
    combinedDefaults,
} from '../../models/CombinedChart';
export type CombinedArgs = Partial<typeof combinedDefaults> & {
    params?: RoutineParams;
    fieldToFilter?: string | null;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
    aspectRatio?: string;
};
const CombinedChartView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    fieldToFilter,
    aspectRatio,
    ...args
}: CombinedArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { selectOne } = useSearchPaneContextOrDefault();
    const { ref, width } = useSizeObserver();
    const { swap, order, missing, structure, firstSeries, secondSeries } = {
        ...combinedDefaults,
        ...args,
    };
    const prepared = useMemo(() => {
        try {
            return {
                result: prepareCombined(
                    Array.isArray(formatData) ? formatData : [],
                    {
                        swap,
                        order,
                        missing,
                        structure,
                        firstSeries,
                        secondSeries,
                    },
                    locale,
                ),
                error: null,
            };
        } catch (error) {
            return {
                result: null,
                error: error instanceof Error ? error.message : 'cc_invalid',
            };
        }
    }, [
        formatData,
        swap,
        order,
        missing,
        structure,
        firstSeries,
        secondSeries,
        locale,
    ]);
    if (!prepared.result)
        return <Alert severity="warning">{translate(prepared.error)}</Alert>;
    const data = prepared.result;
    if (!data.values.length)
        return (
            <Alert severity="info">
                {translate('cc_error')}
                {data.available.length ? ': ' + data.available.join(', ') : ''}
            </Alert>
        );
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      width - VEGA_ACTIONS_WIDTH,
                      width / 2,
                  )
                : buildCombinedSpec(args, data, translate, locale);
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const props = {
        spec,
        data: { values: data.values },
        aspectRatio,
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
        onClick: fieldToFilter
            ? (datum?: { category?: string; imputed?: boolean }) => {
                  if (datum?.category && !datum.imputed)
                      selectOne({
                          fieldName: fieldToFilter,
                          value: datum.category,
                      });
              }
            : undefined,
    };
    return (
        <div ref={ref}>
            {!data.stats && data.available.length > 2 && (
                <Alert severity="info">
                    {translate('cc_selected')}: {data.selected.join(' / ')}
                </Alert>
            )}
            <CustomActionVegaLite {...props} />
        </div>
    );
};
export const CombinedPreview = ({
    dataset,
    ...args
}: CombinedArgs & { dataset: unknown }) => (
    <CombinedChartView
        {...args}
        fieldToFilter={null}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(CombinedChartView);
