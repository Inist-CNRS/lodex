import { isValidChartFontSize } from '../../utils/chartFontSizes';

export const barDefaults = {
    mode: 'grouped',
    direction: 'horizontal',
    swap: false,
    order: 'totalDesc',
    seriesOrder: 'asc',
    legend: 'top',
    tooltip: true,
    labels: false,
    spacing: 20,
    sizing: 'auto',
    height: 900,
    fontSize: 13,
    axisLabelFontSize: undefined as number | undefined,
    valueFontSize: undefined as number | undefined,
    legendFontSize: undefined as number | undefined,
    labelWidth: 250,
    categoryTitle: '',
    seriesTitle: '',
    valueTitle: '',
    colors: '#4e79a7 #f28e2b #e15759 #76b7b2 #59a14f #edc948 #b07aa1 #ff9da7 #9c755f #bab0ac',
};

type Options = Partial<typeof barDefaults>;
const fontSizes = (o: typeof barDefaults) => {
    const original = isValidChartFontSize(o.fontSize)
        ? o.fontSize
        : barDefaults.fontSize;
    return {
        axis: isValidChartFontSize(o.axisLabelFontSize)
            ? o.axisLabelFontSize
            : original,
        value: isValidChartFontSize(o.valueFontSize)
            ? o.valueFontSize
            : original,
        legend: isValidChartFontSize(o.legendFontSize)
            ? o.legendFontSize
            : original,
        original,
    };
};
const label = (v: unknown) =>
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : '';

export function prepareBars(rows: unknown[], options: Options, locale = 'fr') {
    const o = { ...barDefaults, ...options };
    const groups = new Map<string, Map<string, number>>();
    const names = new Set<string>();
    for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const { source, target, weight } = row as Record<string, unknown>;
        const category = label(o.swap ? target : source);
        const series = label(o.swap ? source : target);
        if (!category.trim() || !series.trim() || !label(weight).trim())
            continue;
        const n = Number(weight);
        if (!Number.isFinite(n)) continue;
        const group = groups.get(category) ?? new Map<string, number>();
        group.set(series, (group.get(series) ?? 0) + n);
        groups.set(category, group);
        names.add(series);
    }
    const compare = new Intl.Collator(locale.replace('_', '-'), {
        numeric: true,
    }).compare;
    const seriesNames = [...names].sort(compare);
    if (o.seriesOrder === 'desc') seriesNames.reverse();
    const ranks = new Map(seriesNames.map((name, i) => [name, i]));
    const categories = [...groups]
        .map(([category, group]) => ({
            category,
            group,
            total: [...group.values()].reduce((a, b) => a + b, 0),
        }))
        .sort((a, b) => {
            const byName = compare(a.category, b.category);
            switch (o.order) {
                case 'asc':
                    return byName;
                case 'desc':
                    return -byName;
                case 'totalAsc':
                    return a.total - b.total || byName;
                default:
                    return b.total - a.total || byName;
            }
        });
    const normalized = o.mode === 'normalized';
    return categories.flatMap(({ category, group, total }, categoryRank) => {
        let positive = 0,
            negative = 0;
        return [...group]
            .sort(([a], [b]) => ranks.get(a)! - ranks.get(b)!)
            .map(([series, weight]) => {
                if (normalized && weight < 0) throw new RangeError('negative');
                const value = normalized
                    ? total
                        ? weight / total
                        : 0
                    : weight;
                const start =
                    o.mode === 'grouped' ? 0 : value < 0 ? negative : positive;
                const end = start + value;
                if (value < 0) negative = end;
                else positive = end;
                return {
                    category,
                    series,
                    weight,
                    value,
                    start,
                    end,
                    mid: (start + end) / 2,
                    categoryRank,
                    seriesRank: ranks.get(series)!,
                };
            });
    });
}

export function barHeight(
    options: Options,
    rows: ReturnType<typeof prepareBars>,
) {
    const o = { ...barDefaults, ...options };
    if (o.sizing === 'ratio') return 'container';
    if (o.sizing === 'fixed') return o.height;
    if (o.direction === 'vertical') return 500;
    const groups = new Set(rows.map((row) => row.category)).size;
    // Each group reserves a slot for every series, including missing pairs.
    const slots =
        o.mode === 'grouped' ? new Set(rows.map((row) => row.series)).size : 1;
    const font = fontSizes(o);
    const visibleSize = Math.max(font.axis, o.labels ? font.value : font.axis);
    const step = Math.max(42, slots * (visibleSize + 6));
    return Math.min(3000, Math.max(360, groups * step));
}

export function buildBarSpec(
    options: Options,
    t: (key: string) => string,
    locale = 'en',
) {
    const o = { ...barDefaults, ...options };
    const font = fontSizes(o);
    const horizontal = o.direction === 'horizontal';
    const cat = horizontal ? 'y' : 'x';
    const val = horizontal ? 'x' : 'y';
    const percent = o.mode === 'normalized';
    const grouped = o.mode === 'grouped';
    const format = percent ? '.1%' : ',.2~f';
    const sort = { field: 'seriesRank', op: 'min', order: 'ascending' };
    const palette = o.colors.trim() || barDefaults.colors;
    const common = {
        [cat]: {
            field: 'category',
            type: 'nominal',
            sort: { field: 'categoryRank', op: 'min' },
            scale: { paddingInner: o.spacing / 100, paddingOuter: 0.1 },
            axis: {
                title: o.categoryTitle || null,
                labelLimit: o.labelWidth,
                labelAngle: horizontal ? 0 : -35,
            },
        },
        ...(grouped
            ? {
                  [cat + 'Offset']: {
                      field: 'series',
                      type: 'nominal',
                      sort,
                      scale: { paddingInner: 0.04 },
                  },
              }
            : {}),
        tooltip: o.tooltip
            ? [
                  {
                      field: 'category',
                      type: 'nominal',
                      title: o.categoryTitle || t('mb_category'),
                  },
                  {
                      field: 'series',
                      type: 'nominal',
                      title: o.seriesTitle || t('mb_series'),
                  },
                  {
                      field: 'weight',
                      type: 'quantitative',
                      title: o.valueTitle || t('mb_value'),
                      format: ',.12~g',
                  },
                  ...(percent
                      ? [
                            {
                                field: 'value',
                                type: 'quantitative',
                                format: '.1%',
                                title: t('mb_share'),
                            },
                        ]
                      : []),
              ]
            : null,
    };
    const axis = {
        title: o.valueTitle || null,
        ...(percent ? { format: '.0%' } : {}),
    };
    const scale = percent ? { domain: [0, 1] } : { zero: true };
    const bars = {
        mark: { type: 'bar', orient: o.direction },
        encoding: {
            ...common,
            [val]: {
                field: 'end',
                type: 'quantitative',
                axis,
                scale,
                stack: null,
            },
            [val + '2']: { field: 'start' },
            color: {
                field: 'series',
                type: 'nominal',
                sort,
                scale: { range: palette.split(/\s+/) },
                legend:
                    o.legend === 'none'
                        ? null
                        : { title: o.seriesTitle || null, orient: o.legend },
            },
        },
    };
    // Use rendered dimensions so labels also adapt to resizing and full screen.
    const span = `abs(scale('${val}',datum.end)-scale('${val}',datum.start))`;
    const thickness = `bandwidth('${cat}${grouped ? 'Offset' : ''}')`;
    const fits = `${horizontal ? span : thickness} >= ${font.value * 0.6} * length(format(datum.value, '${format}')) + 4 && ${horizontal ? thickness : span} >= ${font.value + 1}`;
    // Grouped bars have a dedicated row or column. Place the label outside
    // short bars and inside long ones, without changing the domain.
    const inside = `${span} >= length(format(datum.value, '${format}')) * ${font.value * 0.62} + 10`;
    const left = `(datum.value >= 0) != (${inside})`;
    const label = { field: 'value', type: 'quantitative', format };
    const text = {
        mark: {
            type: 'text',
            color: '#141414',
            ...(grouped
                ? {
                      angle: horizontal ? 0 : 270,
                      align: { expr: `${left} ? 'left' : 'right'` },
                      dx: { expr: `${left} ? 4 : -4` },
                      fontSize: {
                          expr: `max(1, min(${font.value}, floor(${thickness} * 0.9)))`,
                      },
                  }
                : { fontSize: font.value }),
        },
        encoding: {
            ...common,
            [val]: {
                field: grouped ? 'end' : 'mid',
                type: 'quantitative',
                axis,
                scale,
            },
            text: grouped
                ? label
                : {
                      condition: { test: fits, ...label },
                      value: '',
                  },
        },
    };
    return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        width: 'container',
        height: 'container',
        config: {
            view: { stroke: null },
            axis: {
                labelFontSize: font.axis,
                titleFontSize: font.original + 1,
            },
            legend: {
                labelFontSize: font.legend,
                titleFontSize: font.original + 1,
            },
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
        },

        layer: o.labels ? [bars, text] : [bars],
    };
}
