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
    buildDonutSpec,
    prepareDonut,
    donutDefaults,
    type DonutOptions,
    type DonutSlice,
} from '../../models/Donut';

export type DonutArgs = DonutOptions & {
    params?: RoutineParams;
    fieldToFilter?: string | null;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
};
const DonutView = ({
    formatData,
    fieldToFilter,
    advancedMode,
    advancedModeSpec,
    ...args
}: DonutArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { selectOne } = useSearchPaneContextOrDefault();
    const { ref, width } = useSizeObserver();
    const diameter = Math.min(
        args.diameter ?? donutDefaults.diameter,
        Math.max(1, width - VEGA_ACTIONS_WIDTH),
    );
    const { order, minShare, fontSize, position } = args;
    const prepared = useMemo(() => {
        try {
            return prepareDonut(
                Array.isArray(formatData) ? formatData : [],
                { diameter, order, minShare, fontSize, position },
                locale,
            );
        } catch (error) {
            if (error instanceof RangeError) return null;
            throw error;
        }
    }, [formatData, diameter, order, minShare, fontSize, position, locale]);
    if (!prepared?.values.length)
        return (
            <Alert severity="info">
                {translate(prepared ? 'dn_empty' : 'dn_negative')}
            </Alert>
        );
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      width - VEGA_ACTIONS_WIDTH,
                      diameter,
                  )
                : buildDonutSpec({ ...args, diameter }, translate, locale);
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const click = (datum?: DonutSlice) => {
        if (datum?.id && fieldToFilter)
            selectOne({ fieldName: fieldToFilter, value: datum.id });
    };
    const props = {
        spec,
        data: { values: prepared.values },
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
        onClick: fieldToFilter ? click : undefined,
    };
    return (
        <div ref={ref} style={{ width: '100%', minWidth: 0 }}>
            {prepared.skipped > 0 && (
                <Alert severity="warning">
                    {translate('dn_skipped')} ({prepared.skipped})
                </Alert>
            )}
            {width > VEGA_ACTIONS_WIDTH && <CustomActionVegaLite {...props} />}
        </div>
    );
};
export const DonutPreview = ({
    dataset,
    ...args
}: DonutArgs & { dataset: unknown }) => (
    <DonutView
        {...args}
        fieldToFilter={null}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(DonutView);
