import { useMemo } from 'react';
import { groupSankeyPaths } from '../../models/SankeyData';
import { Alert } from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import injectData from '../../../injectData';
import { useSizeObserver } from '../../../utils/chartsHooks';
import {
    convertSpecTemplate,
    VEGA_ACTIONS_WIDTH,
    VEGA_DATA_INJECT_TYPE_A,
} from '../../../utils/chartsUtils';
import { CustomActionVega } from '../../../utils/components/vega-component';
import { buildSankeySpec, type SankeyArgs } from '../../models/Sankey';

export const SankeyView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    ...args
}: SankeyArgs & { formatData?: unknown }) => {
    const { translate } = useTranslate();
    const { ref, width } = useSizeObserver();
    const chartWidth = Math.max(520, width - VEGA_ACTIONS_WIDTH - 12);
    const { maxLevels, minOccurrences, maxNodes } = args;
    const other = translate('sankey_other');
    const values = useMemo(
        () =>
            groupSankeyPaths(
                Array.isArray(formatData) ? formatData : [],
                { maxLevels, minOccurrences, maxNodes },
                other,
            ),
        [formatData, maxLevels, minOccurrences, maxNodes, other],
    );
    let spec;
    try {
        if (advancedMode && advancedModeSpec) {
            spec = convertSpecTemplate(
                advancedModeSpec,
                chartWidth,
                args.height ?? 800,
            );
            if (
                !Array.isArray(spec?.data) ||
                !spec.data.some((d: { name?: string }) => d.name === 'table')
            )
                throw new Error('Vega: data.table');
        } else
            spec = { ...buildSankeySpec(args, translate), width: chartWidth };
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    const chartProps = {
        spec,
        data: { values },
        injectType: VEGA_DATA_INJECT_TYPE_A as typeof VEGA_DATA_INJECT_TYPE_A,
    };
    return (
        <div ref={ref} style={{ width: '100%', overflowX: 'auto' }}>
            {width > 0 && <CustomActionVega {...chartProps} />}
        </div>
    );
};

export const SankeyPreview = ({
    dataset,
    ...args
}: SankeyArgs & { dataset: unknown }) => (
    <SankeyView
        {...args}
        formatData={(dataset as { values?: unknown })?.values}
    />
);

export default injectData(null, null, true)(SankeyView);
