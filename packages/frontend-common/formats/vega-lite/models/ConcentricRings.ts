import {
    isValidChartFontSize,
    ringCenterStyles,
} from '../../utils/chartFontSizes';

export const ringDefaults = {
    swap: false,
    labels: true,
    values: false,
    percentages: true,
    center: true,
    centerText: '',
    diameter: 600,
    hole: 32,
    innerThickness: 45,
    fontSize: 12,
    centerValueFontSize: undefined as number | undefined,
    centerTextFontSize: undefined as number | undefined,
    legendFontSize: undefined as number | undefined,
    minShare: 4,
    tooltip: true,
    legend: false,
    innerColors: '#8ac6a0 #eab0a9 #91b9dc #cfb8e3 #eed38e #b2d8d8',
    outerColors:
        '#63b6da #ebc257 #83c67c #daab84 #ba9ade #e49994 #b4c6de #c0d0a6 #f1c0d8 #e5bf89',
};

export type RingOptions = Partial<typeof ringDefaults>;
const term = (v: unknown) =>
    typeof v === 'string' ||
    typeof v === 'boolean' ||
    (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : '';
export interface RingSlice {
    level: number;
    source: string;
    target: string;
    label: string;
    weight: number;
    share: number;
    parentShare: number;
    start: number;
    end: number;
    mid: number;
}
export function prepareRings(
    rows: unknown[],
    options: RingOptions = {},
    locale = 'fr',
) {
    const groups = new Map<string, Map<string, number>>();
    let skipped = 0;
    for (const row of rows) {
        if (!row || typeof row !== 'object') {
            skipped++;
            continue;
        }
        const { source, target, weight } = row as Record<string, unknown>;
        const parent = term(options.swap ? target : source);
        const child = term(options.swap ? source : target);
        const n =
            typeof weight === 'number' ||
            (typeof weight === 'string' && weight.trim() !== '')
                ? Number(weight)
                : NaN;
        if (!parent.trim() || !child.trim() || !Number.isFinite(n)) {
            skipped++;
            continue;
        }
        if (n < 0) throw new RangeError('negative');
        if (!n) continue;
        const group = groups.get(parent) ?? new Map<string, number>();
        group.set(child, (group.get(child) ?? 0) + n);
        groups.set(parent, group);
    }
    const compare = new Intl.Collator(locale, { numeric: true }).compare;
    const parents = [...groups]
        .map(([source, children]) => ({
            source,
            children,
            total: [...children.values()].reduce((a, b) => a + b, 0),
        }))
        .sort((a, b) => b.total - a.total || compare(a.source, b.source));
    const total = parents.reduce((a, b) => a + b.total, 0);
    if (!Number.isFinite(total)) throw new RangeError('overflow');
    if (!total) return { total, skipped, values: [] as RingSlice[] };
    const values: RingSlice[] = [];
    let cumulative = 0;
    const angle = (weight: number) => (weight / total) * 2 * Math.PI;
    for (const { source, children, total: parentTotal } of parents) {
        const start = angle(cumulative);
        for (const [target, weight] of [...children].sort(
            ([a, x], [b, y]) => y - x || compare(a, b),
        )) {
            const a = angle(cumulative);
            cumulative += weight;
            const b = angle(cumulative);
            values.push({
                level: 2,
                source,
                target,
                label: target,
                weight,
                share: weight / total,
                parentShare: weight / parentTotal,
                start: a,
                end: b,
                mid: (a + b) / 2,
            });
        }
        const end = angle(cumulative);
        values.push({
            level: 1,
            source,
            target: '',
            label: source,
            weight: parentTotal,
            share: parentTotal / total,
            parentShare: 1,
            start,
            end,
            mid: (start + end) / 2,
        });
    }
    values.push({
        level: 0,
        source: '',
        target: '',
        label: '',
        weight: total,
        share: 1,
        parentShare: 1,
        start: 0,
        end: 2 * Math.PI,
        mid: 0,
    });
    return { total, skipped, values };
}

export function buildRingSpec(
    options: RingOptions,
    t: (key: string) => string,
    locale = 'en',
) {
    const o = { ...ringDefaults, ...options };
    const radius = 'max(1, min(width,height)/2 - 6)';
    const hole = `(${radius}) * ${o.hole / 100}`;
    const boundary = `(${radius}) * ${(o.hole + ((100 - o.hole) * o.innerThickness) / 100) / 100}`;
    const font = o.fontSize;
    const format = ',.2~f';
    const layers: object[] = [];
    for (const level of [1, 2]) {
        const inner = level === 1 ? hole : boundary;
        const outer = level === 1 ? boundary : radius;
        const r = `((${inner})+(${outer}))/2`;
        const colors =
            (level === 1 ? o.innerColors : o.outerColors).trim() ||
            (level === 1 ? ringDefaults.innerColors : ringDefaults.outerColors);
        const transform = [{ filter: `datum.level === ${level}` }];
        const tooltip = o.tooltip
            ? [
                  { field: 'source', type: 'nominal', title: t('cr_inner') },
                  ...(level === 2
                      ? [
                            {
                                field: 'target',
                                type: 'nominal',
                                title: t('cr_outer'),
                            },
                        ]
                      : []),
                  {
                      field: 'weight',
                      type: 'quantitative',
                      title: t('cr_value'),
                      format: ',.12~f',
                  },
                  {
                      field: 'share',
                      type: 'quantitative',
                      title: t('cr_share'),
                      format: '.1%',
                  },
                  ...(level === 2
                      ? [
                            {
                                field: 'parentShare',
                                type: 'quantitative',
                                title: t('cr_parentShare'),
                                format: '.1%',
                            },
                        ]
                      : []),
              ]
            : null;
        layers.push({
            transform,
            mark: {
                type: 'arc',
                innerRadius: { expr: inner },
                outerRadius: { expr: outer },
                stroke: 'white',
                strokeWidth: 1,
            },
            encoding: {
                theta: {
                    field: 'start',
                    type: 'quantitative',
                    scale: null,
                    stack: null,
                },
                theta2: { field: 'end' },
                color: {
                    field: 'label',
                    type: 'nominal',
                    scale: { range: colors.split(/\s+/) },
                    legend: o.legend
                        ? {
                              title: t(level === 1 ? 'cr_inner' : 'cr_outer'),
                              orient: 'bottom',
                              columns: 3,
                              labelLimit: 180,
                              ...(isValidChartFontSize(o.legendFontSize)
                                  ? { labelFontSize: o.legendFontSize }
                                  : {}),
                          }
                        : null,
                },
                tooltip,
            },
        });
        if (o.labels || o.values || o.percentages) {
            const lines = [
                ...(o.labels ? ['datum.label'] : []),
                ...(o.values ? [`format(datum.weight, '${format}')`] : []),
                ...(o.percentages ? ["format(datum.share,'.1%')"] : []),
            ];
            const lineCount = lines.length;
            // Hide labels when their angular or radial space is too small.
            const maxChars = `max(3,min(32,floor((${outer}-${inner})/(${font * 0.55}))))`;
            const labelLines = lines.map((l, i) =>
                i === 0 && o.labels ? `truncate(${l}, ${maxChars})` : l,
            );
            const halfWidth = `(${font * 0.56} * max(${labelLines.map((l) => `length(${l})`).join(',')},1)/2+2)`;
            const halfHeight = `(${font * lineCount * 1.15}/2+2)`;
            const x = `abs(sin(datum.mid)*(${r}))`;
            const y = `abs(cos(datum.mid)*(${r}))`;
            const near = `pow(max(0,${x}-${halfWidth}),2)+pow(max(0,${y}-${halfHeight}),2)`;
            const far = `pow(${x}+${halfWidth},2)+pow(${y}+${halfHeight},2)`;
            const wedge = `(${r})*sin(min(PI/2,(datum.end-datum.start)/2)) >= sqrt(pow(${halfWidth},2)+pow(${halfHeight},2))`;
            const test = `datum.share >= ${o.minShare / 100} && (${near}) >= pow(${inner},2) && (${far}) <= pow(${outer},2) && (${wedge})`;
            layers.push({
                transform: [
                    ...transform,
                    {
                        calculate: `${test} ? [${labelLines.join(',')}] : []`,
                        as: 'display',
                    },
                ],
                mark: {
                    type: 'text',
                    fontSize: font,
                    lineHeight: font * 1.15,
                    align: 'center',
                    baseline: 'middle',
                    color: '#18212b',
                },
                encoding: {
                    theta: {
                        field: 'mid',
                        type: 'quantitative',
                        scale: null,
                        stack: null,
                    },
                    radius: { value: { expr: r } },
                    text: { field: 'display', type: 'nominal' },
                    tooltip,
                },
            });
        }
    }
    if (o.center) {
        const center = ringCenterStyles({
            font,
            hole,
            formattedTotal: `format(datum.weight,'${format}')`,
            hasCaption: Boolean(o.centerText),
            centerValueFontSize: o.centerValueFontSize,
            centerTextFontSize: o.centerTextFontSize,
        });
        const transform = [{ filter: 'datum.level === 0' }];
        layers.push({
            transform,
            mark: {
                type: 'text',
                fontSize: {
                    expr: `max(1,min(${font * 1.6}, (${hole})*1.6 / (max(1,length(format(datum.weight,'${format}'))) * .62), (${hole})*.55))`,
                },
                fontWeight: 'bold',
                dy: o.centerText
                    ? { expr: `-min(${font * 0.65},(${hole})*.25)` }
                    : 0,
                ...center?.value,
            },
            encoding: {
                text: { field: 'weight', type: 'quantitative', format },
            },
        });
        if (o.centerText)
            layers.push({
                transform,
                mark: {
                    type: 'text',
                    fontSize: { expr: `max(1,min(${font},(${hole})*.4))` },
                    dy: { expr: `min(${font},(${hole})*.4)` },
                    ...center?.caption,
                },
                encoding: {
                    text: {
                        value: {
                            expr: `truncate(${JSON.stringify(o.centerText)}, max(1,floor((${hole})*1.6/(${center ? `(${center.captionSize})` : font}*.62))))`,
                        },
                    },
                },
            });
    }
    return {
        $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
        width: 'container',
        height: o.diameter,
        layer: layers,
        resolve: { scale: { color: 'independent' } },
        config: {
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
