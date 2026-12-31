import { isValidChartFontSize } from '../../utils/chartFontSizes';

export type BoxPlotOptions = {
    flipAxis?: boolean;
    showMean?: boolean;
    showOutliers?: boolean;
    tooltip?: boolean;
    color?: string;
    categoryTitle?: string;
    valueTitle?: string;
    axisLabelFontSize?: number;
};

const statistics = [
    'count',
    'min',
    'q1',
    'median',
    'q3',
    'max',
    'mean',
    'stdDev',
    'outlierCount',
];

export const buildBoxPlotSpec = (
    {
        flipAxis = false,
        showMean = true,
        showOutliers = false,
        tooltip = true,
        color = '#93c5fd',
        categoryTitle,
        valueTitle,
        axisLabelFontSize,
    }: BoxPlotOptions,
    translate: (key: string) => string,
    locale: 'fr' | 'en' = 'en',
) => {
    const axis = flipAxis ? 'y' : 'x';
    const category = flipAxis ? 'x' : 'y';
    const boxSize = {
        expr: `max(1, min(52, bandwidth('${category}') * 0.65))`,
    };
    const medianColor = {
        expr: `luminance(${JSON.stringify(color)}) < 0.22 ? '#ffffff' : '#102346'`,
    };
    const numeric = (field: string, end?: string) => ({
        [axis]: {
            field,
            type: 'quantitative',
            title: valueTitle || null,
            scale: { zero: false },
        },
        ...(end ? { [axis + '2']: { field: end } } : {}),
    });
    const whisker = '#64748b';
    const tick = (field: string, median = false) => ({
        mark: {
            type: 'tick',
            color: median ? medianColor : whisker,
            thickness: median ? 3 : 1,
            size: median
                ? boxSize
                : { expr: `max(1, min(20, bandwidth('${category}') * 0.4))` },
            opacity: 1,
        },
        encoding: numeric(field),
    });
    return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        width: 'container',
        height: flipAxis ? 'container' : { step: 30 },
        encoding: {
            // The routine sorts and limits the groups before sending them.
            [category]: {
                field: 'id',
                type: 'nominal',
                sort: null,
                scale: { type: 'band' },
                ...(flipAxis
                    ? {
                          axis: {
                              labelAngle: 0,
                              labelOverlap: 'greedy',
                              labelPadding: 8,
                          },
                      }
                    : {}),
                title: categoryTitle || null,
            },
            tooltip: tooltip
                ? [
                      {
                          field: 'id',
                          type: 'nominal',
                          title: categoryTitle || translate('boxplot_id'),
                      },
                      ...statistics.map((field) => ({
                          field,
                          type: 'quantitative',
                          title: translate('boxplot_' + field),
                          ...(['mean', 'stdDev'].includes(field)
                              ? { format: '.2f' }
                              : {}),
                      })),
                  ]
                : null,
        },
        layer: [
            {
                mark: { type: 'rule', color: whisker },
                encoding: numeric('lowerWhisker', 'upperWhisker'),
            },
            tick('lowerWhisker'),
            tick('upperWhisker'),
            {
                mark: {
                    type: 'bar',
                    size: boxSize,
                    color,
                    stroke: '#475569',
                    cornerRadius: 2,
                },
                encoding: numeric('q1', 'q3'),
            },
            tick('median', true),
            ...(showMean
                ? [
                      {
                          mark: {
                              type: 'point',
                              shape: 'diamond',
                              filled: true,
                              color: '#dc2626',
                              size: 68,
                              opacity: 1,
                              stroke: '#fff',
                              strokeWidth: 0.8,
                          },
                          encoding: numeric('mean'),
                      },
                  ]
                : []),
            ...(showOutliers
                ? [
                      {
                          transform: [
                              { flatten: ['outliers'], as: ['outlier'] },
                          ],
                          mark: {
                              type: 'point',
                              color: whisker,
                              size: 18,
                              opacity: 0.42,
                              strokeWidth: 1.2,
                          },
                          encoding: {
                              ...numeric('outlier'),
                              tooltip: tooltip
                                  ? [
                                        {
                                            field: 'id',
                                            type: 'nominal',
                                            title:
                                                categoryTitle ||
                                                translate('boxplot_id'),
                                        },
                                        {
                                            field: 'outlier',
                                            type: 'quantitative',
                                            title:
                                                valueTitle ||
                                                translate('value'),
                                        },
                                    ]
                                  : null,
                          },
                      },
                  ]
                : []),
        ],
        config: {
            ...(locale === 'fr'
                ? {
                      locale: {
                          number: {
                              decimal: ',',
                              thousands: '\u202f',
                              grouping: [3],
                              currency: ['', '\u00a0€'],
                          },
                      },
                  }
                : {}),
            view: { stroke: null },
            axis: {
                labelFontSize: isValidChartFontSize(axisLabelFontSize)
                    ? axisLabelFontSize
                    : 12,
                titleFontSize: 13,
            },
        },
    };
};
