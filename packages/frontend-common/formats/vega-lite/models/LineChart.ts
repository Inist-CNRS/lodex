import { chartFontConfig } from '../../utils/chartFontSizes';

export const lineDefaults = {
    swap: false,
    order: 'asc',
    missing: 'connect',
    area: false,
    opacity: 25,
    points: true,
    size: 55,
    width: 2,
    interpolation: 'linear',
    legend: true,
    axisLabelFontSize: undefined as number | undefined,
    legendFontSize: undefined as number | undefined,
    tooltip: true,
    colors: '#2563eb #e76f21 #008571 #a347ba #cc3956 #617184',
    x: '',
    y: '',
    series: '',
};
type Options = Partial<typeof lineDefaults>;
type Point = {
    _id: string;
    value: number | null;
    series: string;
    position: number;
    imputed?: boolean;
};

export function prepareLineData(rows: unknown[], args: Options = {}) {
    const { order, swap, missing } = { ...lineDefaults, ...args };
    const groups = new Map<string, Map<string, Point>>();
    const categories = new Set<string>();
    let multiple = false;
    for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const r = row as Record<string, unknown>;
        const paired = 'weight' in r;
        const id = paired ? (swap ? r.target : r.source) : r._id ?? r.id;
        const series = paired ? (swap ? r.source : r.target) : '';
        const raw = paired ? r.weight : r.value;
        if (
            id == null ||
            String(id).trim() === '' ||
            series == null ||
            !(typeof raw === 'number' || typeof raw === 'string') ||
            String(raw).trim() === '' ||
            !Number.isFinite(Number(raw))
        )
            continue;
        multiple ||= paired;
        const key = String(id),
            name = String(series);
        categories.add(key);
        if (!groups.has(name)) groups.set(name, new Map());
        const group = groups.get(name)!;
        group.set(key, {
            _id: key,
            value: (group.get(key)?.value ?? 0) + Number(raw),
            series: name,
            position: 0,
        });
    }
    let keys = Array.from(categories);
    const fill = missing !== 'connect';
    if (
        fill &&
        order !== 'input' &&
        keys.length &&
        keys.every((k) => /^\d{4}$/.test(k))
    ) {
        const years = keys.map(Number);
        const first = Math.min(...years),
            last = Math.max(...years);
        keys = Array.from({ length: last - first + 1 }, (_, i) =>
            String(first + i),
        );
    }
    if (order !== 'input') {
        const collator = new Intl.Collator(undefined, { numeric: true });
        const numeric = keys.every((key) => Number.isFinite(Number(key)));
        keys.sort(
            (a, b) =>
                (order === 'desc' ? -1 : 1) *
                (numeric ? Number(a) - Number(b) : collator.compare(a, b)),
        );
    }
    if (fill && keys.length * groups.size > 100000)
        throw new RangeError('lc_large');
    const positions = new Map(keys.map((key, i) => [key, i]));
    const values: Point[] = [];
    for (const [series, group] of groups) {
        if (fill)
            keys.forEach((key, position) => {
                if (!group.has(key))
                    group.set(key, {
                        _id: key,
                        series,
                        value: missing === 'zero' ? 0 : null,
                        imputed: true,
                        position,
                    });
            });
        for (const point of group.values()) {
            point.position = positions.get(point._id)!;
            values.push(point);
        }
    }
    values.sort((a, b) => a.position - b.position);
    return { values, multiple };
}

export const buildLineChartSpec = (
    args: Options,
    multiple: boolean,
    translate: (key: string) => string,
    locale = 'en',
) => {
    const o = { ...lineDefaults, ...args };
    const palette = (o.colors.trim() || lineDefaults.colors).split(/\s+/);
    const curve = {
        interpolate: o.interpolation,
        invalid: 'break-paths-show-domains',
    };
    const seriesTitle = o.series || translate('lc_group');
    const quantitative = {
        field: 'value',
        type: 'quantitative',
        title: o.y || null,
        stack: null,
    };
    return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        width: 'container',
        height: 'container',
        encoding: {
            x: {
                field: '_id',
                type: 'ordinal',
                sort: { field: 'position', op: 'min' },
                title: o.x || null,
                axis: { labelAngle: 0, labelOverlap: 'greedy' },
            },
            y: quantitative,
            color: multiple
                ? {
                      field: 'series',
                      type: 'nominal',
                      scale: { range: palette },
                      legend: o.legend
                          ? {
                                title: seriesTitle,
                                orient: 'bottom',
                                symbolOpacity: 1,
                            }
                          : null,
                  }
                : { value: palette[0] },
            tooltip: o.tooltip
                ? [
                      {
                          field: '_id',
                          type: 'nominal',
                          title: o.x || translate('lc_category'),
                      },
                      ...(multiple
                          ? [
                                {
                                    field: 'series',
                                    type: 'nominal',
                                    title: seriesTitle,
                                },
                            ]
                          : []),
                      {
                          field: 'value',
                          type: 'quantitative',
                          title: o.y || translate('value'),
                      },
                  ]
                : null,
        },
        layer: [
            ...(o.area
                ? [
                      {
                          mark: {
                              ...curve,
                              type: 'area',
                              opacity: o.opacity / 100,
                          },
                      },
                  ]
                : []),
            { mark: { ...curve, type: 'line', strokeWidth: o.width } },
            {
                mark: {
                    type: 'point',
                    filled: true,
                    size: o.points ? o.size : 120,
                    opacity: o.points ? 1 : 0,
                },
                encoding: {
                    opacity: {
                        condition: {
                            param: 'lineHover',
                            empty: false,
                            value: 1,
                        },
                        value: o.points ? 1 : 0,
                    },
                },
                params: [
                    {
                        name: 'lineHover',
                        select: {
                            type: 'point',
                            on: 'pointerover',
                            clear: 'pointerout',
                            fields: ['_id', 'series'],
                        },
                    },
                ],
            },
        ],
        config: {
            ...chartFontConfig(
                o.axisLabelFontSize,
                multiple && o.legend ? o.legendFontSize : undefined,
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
};
