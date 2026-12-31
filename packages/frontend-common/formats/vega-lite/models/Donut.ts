import {
    isValidChartFontSize,
    ringCenterStyles,
} from '../../utils/chartFontSizes';

export const donutDefaults = {
    labels: true,
    values: false,
    percentages: true,
    center: true,
    centerText: '',
    diameter: 600,
    hole: 50,
    fontSize: 12,
    centerValueFontSize: undefined as number | undefined,
    centerTextFontSize: undefined as number | undefined,
    legendFontSize: undefined as number | undefined,
    minShare: 3,
    position: 'inside',
    order: 'valueDesc',
    tooltip: true,
    legend: false,
    colors: '#8ac6a0 #eed38e #91b9dc #cfb8e3 #daab84 #eab0a9 #b2d8d8 #b4c6de #f1c0d8 #bababa',
};
export type DonutOptions = Partial<typeof donutDefaults>;
const term = (v: unknown) =>
    typeof v === 'string' ||
    typeof v === 'boolean' ||
    (typeof v === 'number' && Number.isFinite(v))
        ? String(v)
        : '';
export interface DonutSlice {
    id: string;
    value: number;
    share: number;
    start: number;
    end: number;
    mid: number;
    side: number;
    lane: number | null;
    rank: number;
}
export function prepareDonut(
    rows: unknown[],
    options: DonutOptions = {},
    locale = 'fr',
) {
    const o = { ...donutDefaults, ...options };
    const counts = new Map<string, number>();
    let skipped = 0;
    for (const row of rows) {
        if (!row || typeof row !== 'object') {
            skipped++;
            continue;
        }
        const { _id, id, value } = row as Record<string, unknown>;
        const label = term(_id ?? id);
        const n =
            typeof value === 'number' ||
            (typeof value === 'string' && value.trim() !== '')
                ? Number(value)
                : NaN;
        if (!label.trim() || !Number.isFinite(n)) {
            skipped++;
            continue;
        }
        if (n < 0) throw new RangeError('negative');
        if (n > 0) counts.set(label, (counts.get(label) ?? 0) + n);
    }
    const compare = new Intl.Collator(locale, { numeric: true }).compare;
    const entries = [...counts].sort(([a, x], [b, y]) =>
        o.order === 'asc'
            ? compare(a, b)
            : o.order === 'desc'
              ? compare(b, a)
              : o.order === 'valueAsc'
                ? x - y || compare(a, b)
                : y - x || compare(a, b),
    );
    const total = entries.reduce((a, [, n]) => a + n, 0);
    if (!Number.isFinite(total)) throw new RangeError('overflow');
    let running = 0;
    const values: DonutSlice[] = entries.map(([id, value], rank) => {
        const start = (running / total) * 2 * Math.PI;
        running += value;
        const end = (running / total) * 2 * Math.PI;
        const mid = (start + end) / 2;
        return {
            id,
            value,
            share: value / total,
            start,
            end,
            mid,
            side: Math.sin(mid) >= 0 ? 1 : -1,
            lane: null,
            rank,
        };
    });
    // External labels occupy independent, vertically ordered lanes on both sides.
    // Reserve room for two text lines and prioritize the largest slices.
    const maxPerSide = Math.max(
        1,
        Math.floor((o.diameter - 24) / (o.fontSize * 2.7)),
    );
    for (const side of [-1, 1]) {
        const visible = values
            .filter((v) => v.side === side && v.share >= o.minShare / 100)
            .sort((a, b) => b.value - a.value)
            .slice(0, maxPerSide)
            .sort((a, b) => Math.cos(b.mid) - Math.cos(a.mid));
        const spacing = 2 / maxPerSide;
        const positions = visible.map((v, i) =>
            Math.max(
                -1 + i * spacing,
                Math.min(
                    1 - (visible.length - 1 - i) * spacing,
                    -Math.cos(v.mid),
                ),
            ),
        );
        for (let i = 1; i < positions.length; i++)
            positions[i] = Math.max(positions[i], positions[i - 1] + spacing);
        visible.forEach((v, i) => {
            v.lane = positions[i];
        });
    }
    return { total, skipped, values };
}

export function buildDonutSpec(
    options: DonutOptions,
    t: (key: string) => string,
    locale = 'en',
) {
    const o = { ...donutDefaults, ...options };
    const outside =
        o.position === 'outside' && (o.labels || o.values || o.percentages);
    const radius = outside
        ? 'max(1,min(width*0.52,height-36)/2-10)'
        : 'max(1,min(width,height)/2-6)';
    const hole = '(' + radius + ') * ' + o.hole / 100;
    const r = '((' + radius + ')+(' + hole + '))/2';
    const font = o.fontSize;
    const format = ',.2~f';
    const tooltip = o.tooltip
        ? [
              { field: 'id', type: 'nominal', title: t('dn_category') },
              {
                  field: 'value',
                  type: 'quantitative',
                  title: t('dn_value'),
                  format: ',.12~f',
              },
              {
                  field: 'share',
                  type: 'quantitative',
                  title: t('dn_share'),
                  format: '.1%',
              },
          ]
        : null;
    const layers: object[] = [
        {
            mark: {
                type: 'arc',
                innerRadius: { expr: hole },
                outerRadius: { expr: radius },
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
                    field: 'id',
                    type: 'nominal',
                    sort: { field: 'rank', op: 'min' },
                    scale: {
                        range: (o.colors.trim() || donutDefaults.colors).split(
                            /\s+/,
                        ),
                    },
                    legend: o.legend
                        ? {
                              title: null,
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
        },
    ];
    const metric = [
        ...(o.values ? ["format(datum.value, '" + format + "')"] : []),
        ...(o.percentages ? ["format(datum.share,'.1%')"] : []),
    ].join(" + ' · ' + ");
    const lines = (label: string) => [
        ...(o.labels ? [label] : []),
        ...(metric ? [metric] : []),
    ];
    if (outside) {
        const edge = '(' + radius + ')+6';
        const labelX = 'width/2+datum.side*(' + radius + '+24)';
        const laneY = 'height/2+datum.lane*(height/2-14)';
        const anchorX = 'width/2+sin(datum.mid)*(' + radius + ')';
        const anchorY = 'height/2-cos(datum.mid)*(' + radius + ')';
        const elbowX = 'width/2+datum.side*(' + edge + ')';
        const val = (expr: string) => ({ value: { expr } });
        const transform = [{ filter: 'datum.lane !== null' }];
        const maxChars =
            'max(3,floor((width/2-(' + radius + ')-30)/(' + font + '*.62)))';
        const labelLines = lines('truncate(datum.id,' + maxChars + ')');
        const textTransform = [
            ...transform,
            {
                calculate:
                    '[' +
                    labelLines
                        .map((l) => 'truncate(' + l + ',' + maxChars + ')')
                        .join(',') +
                    ']',
                as: 'display',
            },
        ];
        // Two straight segments lead from the slice to its label, preserving vertical order.
        layers.push({
            transform,
            mark: { type: 'rule', color: '#858585' },
            encoding: {
                x: val(anchorX),
                y: val(anchorY),
                x2: val(elbowX),
                y2: val(laneY),
                tooltip,
            },
        });
        layers.push({
            transform,
            mark: { type: 'rule', color: '#858585' },
            encoding: {
                x: val(elbowX),
                y: val(laneY),
                x2: val(labelX + '-datum.side*4'),
                y2: val(laneY),
                tooltip,
            },
        });
        layers.push({
            transform: textTransform,
            mark: {
                type: 'text',
                fontSize: font,
                lineHeight: font * 1.15,
                baseline: 'middle',
                align: { expr: "datum.side>0?'left':'right'" },
            },
            encoding: {
                x: val(labelX),
                y: val(laneY),
                text: { field: 'display', type: 'nominal' },
                tooltip,
            },
        });
    } else if (o.labels || metric) {
        const maxChars =
            'max(3,min(32,floor((' +
            radius +
            '-(' +
            hole +
            '))/(' +
            font +
            '*.55))))';
        const labelLines = lines('truncate(datum.id,' + maxChars + ')');
        const halfWidth =
            '(' +
            font * 0.56 +
            '*max(' +
            labelLines.map((l) => 'length(' + l + ')').join(',') +
            ',1)/2+2)';
        const halfHeight = '(' + font * labelLines.length * 1.15 + '/2+2)';
        const x = 'abs(sin(datum.mid)*(' + r + '))',
            y = 'abs(cos(datum.mid)*(' + r + '))';
        const near =
            'pow(max(0,' +
            x +
            '-' +
            halfWidth +
            '),2)+pow(max(0,' +
            y +
            '-' +
            halfHeight +
            '),2)';
        const far =
            'pow(' +
            x +
            '+' +
            halfWidth +
            ',2)+pow(' +
            y +
            '+' +
            halfHeight +
            ',2)';
        const test =
            'datum.share >= ' +
            o.minShare / 100 +
            ' && (' +
            near +
            ')>=pow(' +
            hole +
            ',2) && (' +
            far +
            ')<=pow(' +
            radius +
            ',2) && (' +
            r +
            ')*sin(min(PI/2,(datum.end-datum.start)/2))>=sqrt(pow(' +
            halfWidth +
            ',2)+pow(' +
            halfHeight +
            ',2))';
        layers.push({
            transform: [
                {
                    calculate: test + '?[' + labelLines.join(',') + ']:[]',
                    as: 'display',
                },
            ],
            mark: {
                type: 'text',
                fontSize: font,
                lineHeight: font * 1.15,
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
    if (o.center) {
        const center = ringCenterStyles({
            font,
            hole,
            formattedTotal: `format(datum.total,'${format}')`,
            hasCaption: Boolean(o.centerText),
            centerValueFontSize: o.centerValueFontSize,
            centerTextFontSize: o.centerTextFontSize,
        });
        const transform = [
            { aggregate: [{ op: 'sum', field: 'value', as: 'total' }] },
        ];
        layers.push({
            transform,
            mark: {
                type: 'text',
                fontWeight: 'bold',
                fontSize: {
                    expr:
                        'max(1,min(' +
                        font * 1.6 +
                        ',(' +
                        hole +
                        ')*1.6/(max(1,length(format(datum.total,' +
                        JSON.stringify(format) +
                        ')))*.62),(' +
                        hole +
                        ')*.55))',
                },
                dy: o.centerText ? -font * 0.65 : 0,
                ...center?.value,
            },
            encoding: {
                text: { field: 'total', type: 'quantitative', format },
            },
        });
        if (o.centerText)
            layers.push({
                transform,
                mark: {
                    type: 'text',
                    fontSize: font,
                    dy: font,
                    ...center?.caption,
                },
                encoding: {
                    text: {
                        value: {
                            expr:
                                'truncate(' +
                                JSON.stringify(o.centerText) +
                                ',max(1,floor((' +
                                hole +
                                ')*1.6/(' +
                                (center
                                    ? '(' + center.captionSize + ')'
                                    : font) +
                                '*.62))))',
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
