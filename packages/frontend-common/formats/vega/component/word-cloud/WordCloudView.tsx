import { Alert, Box } from '@mui/material';
import { useTranslate } from '../../../../i18n/I18NContext';
import injectData from '../../../injectData';
import { useSizeObserver } from '../../../utils/chartsHooks';
import {
    convertSpecTemplate,
    VEGA_ACTIONS_WIDTH,
    VEGA_DATA_INJECT_TYPE_A,
} from '../../../utils/chartsUtils';
import { CustomActionVega } from '../../../utils/components/vega-component';
import { buildWordCloudSpec, type WordCloudArgs } from '../../models/WordCloud';

const WordCloudView = ({
    formatData,
    advancedMode,
    advancedModeSpec,
    ...args
}: WordCloudArgs & { formatData?: unknown }) => {
    const { translate } = useTranslate();
    const { ref, width } = useSizeObserver();
    const chartWidth = Math.max(1, Math.floor(width - VEGA_ACTIONS_WIDTH));
    let spec;
    try {
        spec =
            advancedMode && advancedModeSpec
                ? convertSpecTemplate(
                      advancedModeSpec,
                      chartWidth,
                      args.height ?? 430,
                  )
                : { ...buildWordCloudSpec(args, translate), width: chartWidth };
        if (
            !Array.isArray(spec?.data) ||
            !spec.data.some((d: { name?: string }) => d.name === 'table')
        )
            throw new Error('Vega: data.table');
    } catch (error) {
        return <Alert severity="error">{String(error)}</Alert>;
    }
    return (
        <Box
            ref={ref}
            sx={{
                width: '100%',
                minWidth: 0,
                '& fieldset': {
                    marginInline: 0,
                    paddingInline: 0,
                    boxSizing: 'border-box',
                },
                '& .vega-embed': { boxSizing: 'border-box' },
            }}
        >
            {width > VEGA_ACTIONS_WIDTH && (
                <CustomActionVega
                    spec={spec}
                    data={{
                        values: Array.isArray(formatData) ? formatData : [],
                    }}
                    injectType={VEGA_DATA_INJECT_TYPE_A}
                />
            )}
        </Box>
    );
};

export const WordCloudPreview = ({
    dataset,
    ...args
}: WordCloudArgs & { dataset: unknown }) => (
    <WordCloudView
        {...args}
        formatData={(dataset as { values?: unknown })?.values}
    />
);
export default injectData(null, null, true)(WordCloudView);
