import { chartFontConfig } from '../../utils/chartFontSizes';

export const combinedDefaults = {
    structure: 'auto',
    firstSeries: '',
    secondSeries: '',
    swap: false,
    order: 'asc',
    missing: 'gap',
    firstMark: 'bar',
    secondMark: 'line',
    axes: 'auto',
    points: true,
    legend: true,
    axisLabelFontSize: undefined as number | undefined,
    legendFontSize: undefined as number | undefined,
    tooltip: true,
    firstColor: '#4e79a7',
    secondColor: '#e15759',
    barWidth: 75,
    lineWidth: 3,
    pointSize: 65,
    categoryTitle: '',
    firstTitle: '',
    secondTitle: '',
    firstUnit: '',
    secondUnit: '',
    sharedTitle: '',
};

export type CombinedOptions = Partial<typeof combinedDefaults>;
export const statisticFields = [
    'count',
    'mean',
    'sum',
    'median',
    'min',
    'max',
    'q1',
    'q3',
    'stdDev',
    'outlierCount',
];

const label = (v: unknown) =>
    typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : '';
const number = (v: unknown) =>
    label(v).trim() && Number.isFinite(Number(v)) ? Number(v) : null;

type CombinedPoint = {
    category: string;
    series: string;
    role: 'first' | 'second';
    value: number | null;
    position: number;
    imputed: boolean;
};

export function prepareCombined(
    rows: unknown[],
    args: CombinedOptions = {},
    locale = 'en',
) {
    const o = { ...combinedDefaults, ...args };
    const stats =
        o.structure === 'statistics' ||
        (o.structure === 'auto' &&
            rows.some(
                (row) =>
                    row &&
                    typeof row === 'object' &&
                    'count' in row &&
                    'mean' in row &&
                    ('id' in row || '_id' in row),
            ));
    const categories = new Map<string, Map<string, number>>();
    const names = new Set<string>();
    for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const r = row as Record<string, unknown>;
        const category = label(
            stats ? r.id ?? r._id : o.swap ? r.target : r.source,
        );
        if (!category.trim()) continue;
        if (stats) {
            if (categories.has(category)) throw new Error('cc_duplicate');
            const fields = new Map<string, number>();
            for (const key of statisticFields) {
                const v = number(r[key]);
                if (v !== null) {
                    fields.set(key, v);
                    names.add(key);
                }
            }
            if (fields.size) categories.set(category, fields);
        } else {
            const series = label(o.swap ? r.source : r.target);
            const v = number(r.weight);
            if (!series.trim() || v === null) continue;
            const group = categories.get(category) ?? new Map<string, number>();
            const sum = (group.get(series) ?? 0) + v;
            if (!Number.isFinite(sum)) throw new Error('cc_invalid');
            group.set(series, sum);
            categories.set(category, group);
            names.add(series);
        }
    }

    const compare = new Intl.Collator(locale.replace('_', '-'), {
        numeric: true,
    }).compare;
    const available = stats
        ? statisticFields.filter((name) => names.has(name))
        : [...names].sort(compare);
    const first =
        o.firstSeries || available.find((name) => name !== o.secondSeries);
    const second = o.secondSeries || available.find((name) => name !== first);
    if (
        !first ||
        !second ||
        first === second ||
        !names.has(first) ||
        !names.has(second)
    ) {
        return {
            values: [] as CombinedPoint[],
            selected: [] as string[],
            available,
            stats,
        };
    }

    let keys = [...categories]
        .filter(([, group]) => group.has(first) || group.has(second))
        .map(([key]) => key);
    if (o.order !== 'input') {
        keys.sort((a, b) => (o.order === 'desc' ? -1 : 1) * compare(a, b));
        if (
            o.missing !== 'connect' &&
            keys.length &&
            keys.every((key) => /^\d{4}$/.test(key))
        ) {
            const years = keys.map(Number);
            const min = Math.min(...years);
            const max = Math.max(...years);
            keys = Array.from({ length: max - min + 1 }, (_, i) =>
                String(o.order === 'desc' ? max - i : min + i).padStart(4, '0'),
            );
        }
    }
    const selected = [first, second];
    const values: CombinedPoint[] = keys.flatMap((category, position) =>
        selected.flatMap((series, index) => {
            const raw = categories.get(category)?.get(series);
            return raw === undefined && o.missing === 'connect'
                ? []
                : [
                      {
                          category,
                          series,
                          role:
                              index === 0
                                  ? ('first' as const)
                                  : ('second' as const),
                          value: raw ?? (o.missing === 'zero' ? 0 : null),
                          position,
                          imputed: raw === undefined,
                      },
                  ];
        }),
    );
    return { values, selected, available, stats };
}

type Prepared = ReturnType<typeof prepareCombined>;
const numericFormat = ',.2~f';

export function buildCombinedSpec(
    args: CombinedOptions,
    prepared: Pick<Prepared, 'selected' | 'stats'>,
    t: (key: string) => string,
    locale = 'en',
) {
    const o = { ...combinedDefaults, ...args };
    const independent =
        o.axes === 'independent' || (o.axes === 'auto' && prepared.stats);
    const names =
        prepared.selected.length === 2
            ? prepared.selected
            : ['first', 'second'];
    const titles = names.map(
        (name, i) =>
            (i === 0 ? o.firstTitle : o.secondTitle) ||
            (prepared.stats && statisticFields.includes(name)
                ? t('cc_stat_' + name)
                : name),
    );
    const colors = [o.firstColor, o.secondColor];
    const unit = [o.firstUnit, o.secondUnit];
    const sharedTitle = o.sharedTitle || titles.join(' / ');
    const axisTitle = titles.map((title, i) =>
        unit[i] ? title + ' (' + unit[i] + ')' : title,
    );
    const sharedUnit = unit[0] && unit[0] === unit[1] ? unit[0] : '';
    const domain = ['first', 'second'];
    const marks = [o.firstMark, o.secondMark];

    // Both layers use the same band scale and position, even for missing pairs.
    // The series role, rather than a hard-coded category name, drives the color.
    const layer = (i: number) => {
        const role = domain[i];
        const kind = marks[i];
        const color = colors[i];
        const suffix = independent ? unit[i] : sharedUnit;
        return {
            transform: [{ filter: { field: 'role', equal: role } }],
            mark:
                kind === 'bar'
                    ? {
                          type: 'bar',
                          width: { band: o.barWidth / 100 },
                          opacity: 0.85,
                      }
                    : kind === 'point'
                      ? {
                            type: 'point',
                            filled: true,
                            size: o.pointSize,
                        }
                      : {
                            type: 'line',
                            strokeWidth: o.lineWidth,
                            invalid: 'break-paths-show-domains',
                            point: o.points
                                ? { filled: true, size: o.pointSize }
                                : false,
                        },
            encoding: {
                y: {
                    field: 'value',
                    type: 'quantitative',
                    stack: null,
                    title: independent ? axisTitle[i] : sharedTitle,
                    scale: { zero: true },
                    axis: {
                        orient: independent && i === 1 ? 'right' : 'left',
                        grid: !independent || i === 0,
                        format: numericFormat,
                        ...(suffix
                            ? {
                                  labelExpr:
                                      'datum.label + ' +
                                      JSON.stringify(' ' + suffix),
                              }
                            : {}),
                        ...(independent
                            ? { titleColor: color, labelColor: color }
                            : {}),
                    },
                },
                color: {
                    field: 'role',
                    type: 'nominal',
                    scale: { domain, range: colors },
                    legend: o.legend
                        ? {
                              title: null,
                              orient: 'bottom',
                              symbolOpacity: 1,
                              labelExpr:
                                  'datum.value === "first" ? ' +
                                  JSON.stringify(titles[0]) +
                                  ' : ' +
                                  JSON.stringify(titles[1]),
                          }
                        : null,
                },
                tooltip: o.tooltip
                    ? [
                          {
                              field: 'category',
                              type: 'nominal',
                              title: o.categoryTitle || t('cc_category'),
                          },
                          {
                              field: 'value',
                              type: 'quantitative',
                              title: axisTitle[i],
                              format: numericFormat,
                          },
                      ]
                    : null,
                order: { field: 'position', type: 'quantitative' },
            },
        };
    };
    // Place bars behind the other series regardless of the selected left/right axis.
    const layers =
        marks[1] === 'bar' && marks[0] !== 'bar'
            ? [layer(1), layer(0)]
            : [layer(0), layer(1)];
    return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        width: 'container',
        height: 'container',
        encoding: {
            x: {
                field: 'category',
                type: 'ordinal',
                title: o.categoryTitle || null,
                sort: { field: 'position', op: 'min' },
                scale: { type: 'band', paddingInner: 0.2, paddingOuter: 0.1 },
                axis: { labelAngle: 0, labelOverlap: 'greedy' },
            },
            ...(marks.every((mark) => mark === 'bar')
                ? {
                      xOffset: {
                          field: 'role',
                          type: 'nominal',
                          scale: { domain },
                      },
                  }
                : {}),
        },
        layer: layers,
        resolve: { scale: { y: independent ? 'independent' : 'shared' } },
        config: {
            ...chartFontConfig(
                o.axisLabelFontSize,
                o.legend ? o.legendFontSize : undefined,
            ),
            view: { stroke: null },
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
    };
}
