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
    buildRingSpec,
    prepareRings,
    ringDefaults,
    type RingOptions,
    type RingSlice,
} from '../../models/ConcentricRings';

export type RingArgs = RingOptions & {
    params?: RoutineParams;
    innerField?: string | null;
    outerField?: string | null;
    advancedMode?: boolean;
    advancedModeSpec?: string | null;
};
const ConcentricRingsView = ({
    formatData,
    innerField,
    outerField,
    advancedMode,
    advancedModeSpec,
    ...args
}: RingArgs & { formatData?: unknown }) => {
    const { translate, locale } = useTranslate();
    const { selectOne } = useSearchPaneContextOrDefault();
    const { ref, width } = useSizeObserver();
    const prepared = useMemo(() => {
        try {
            return prepareRings(
                Array.isArray(formatData) ? formatData : [],
                { swap: args.swap },
                locale,
            );
        } catch (error) {
            if (error instanceof RangeError) return null;
            throw error;
        }
    }, [formatData, args.swap, locale]);
    if (!prepared?.values.length)
        return (
            <Alert severity="info">
                {translate(prepared ? 'cr_empty' : 'cr_negative')}
            </Alert>
        );
    const diameter = Math.min(
        args.diameter ?? ringDefaults.diameter,
        Math.max(1, width - VEGA_ACTIONS_WIDTH),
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
                : buildRingSpec({ ...args, diameter }, translate, locale);
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const click = (datum?: RingSlice) => {
        if (datum?.level === 1 && innerField)
            selectOne({ fieldName: innerField, value: datum.source });
        if (datum?.level === 2 && outerField)
            selectOne({ fieldName: outerField, value: datum.target });
    };
    const props = {
        spec,
        data: { values: prepared.values },
        injectType: VEGA_LITE_DATA_INJECT_TYPE_A,
        onClick: innerField || outerField ? click : undefined,
    };
    return (
        <div ref={ref} style={{ width: '100%', minWidth: 0 }}>
            {prepared.skipped > 0 && (
                <Alert severity="warning">
                    {translate('cr_skipped')} ({prepared.skipped})
                </Alert>
            )}
            {width > VEGA_ACTIONS_WIDTH && <CustomActionVegaLite {...props} />}
        </div>
    );
};
export const RingsPreview = ({
    dataset,
    ...args
}: RingArgs & { dataset: unknown }) => (
    <ConcentricRingsView
        {...args}
        innerField={null}
        outerField={null}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(ConcentricRingsView);
