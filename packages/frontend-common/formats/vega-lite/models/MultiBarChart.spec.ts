/** @jest-environment node */
import { View, parse } from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { barHeight, buildBarSpec, prepareBars } from './MultiBarChart';

const rows = [
    { source: 'A', target: '2025', weight: 5 },
    { source: 'B', target: 2024, weight: '12' },
    { source: 'A', target: '2024', weight: 3 },
];

describe('MultiBarChart', () => {
    it('sorts by total, adds repeated pairs and preserves missing years', () => {
        const bars = prepareBars([...rows, rows[2]], {});
        expect(bars.map((b) => [b.category, b.series, b.weight])).toEqual([
            ['B', '2024', 12],
            ['A', '2024', 6],
            ['A', '2025', 5],
        ]);
    });
    it('orders numeric labels and swaps the fields', () => {
        const bars = prepareBars(
            [
                { source: '10', target: 2020, weight: 0 },
                { source: '2', target: 2020, weight: 3 },
            ],
            { swap: true },
        );
        expect(bars.map((b) => [b.category, b.series])).toEqual([
            ['2020', '2'],
            ['2020', '10'],
        ]);
    });
    it('ignores malformed rows', () => {
        expect(
            prepareBars(
                [
                    null,
                    {},
                    { source: 'A', target: 'B', weight: '' },
                    { source: 'A', target: 'B', weight: 'NaN' },
                ],
                {},
            ),
        ).toEqual([]);
    });
    it('stacks positive and negative values separately', () => {
        const bars = prepareBars(
            [...rows, { source: 'A', target: '2023', weight: -2 }],
            { mode: 'stacked', order: 'asc' },
        );
        expect(bars.map((b) => [b.start, b.end])).toEqual([
            [0, -2],
            [0, 3],
            [3, 8],
            [0, 12],
        ]);
    });
    it('normalizes each category and handles zero totals', () => {
        const opts = { mode: 'normalized' };
        expect(
            prepareBars(
                [...rows, { source: 'C', target: '2020', weight: 0 }],
                opts,
            ).map((b) => b.end),
        ).toEqual([1, 3 / 8, 1, 0]);
        expect(() => prepareBars([{ ...rows[0], weight: -1 }], opts)).toThrow(
            RangeError,
        );
    });
    for (const mode of ['grouped', 'stacked', 'normalized']) {
        it.each(['horizontal', 'vertical'])(
            'renders ' + mode + ' bars in %s orientation',
            (direction) => {
                const options = {
                    mode,
                    direction,
                    labels: true,
                    seriesOrder: 'desc',
                };
                const spec = {
                    ...buildBarSpec(options, (k) => k, 'fr'),
                    width: 800,
                    height: 450,
                    data: { values: prepareBars(rows, options) },
                };
                const view = new View(
                    parse(compile(spec as unknown as TopLevelSpec).spec),
                    { renderer: 'none' },
                ).run();
                try {
                    const cat = direction === 'horizontal' ? 'y' : 'x';
                    expect(view.scale(cat).domain()).toEqual(['B', 'A']);
                    expect(view.scale('color').domain()).toEqual([
                        '2025',
                        '2024',
                    ]);
                    if (mode === 'grouped')
                        expect(view.scale(cat + 'Offset').domain()).toEqual([
                            '2025',
                            '2024',
                        ]);
                } finally {
                    view.finalize();
                }
            },
        );
    }
});

describe('barHeight', () => {
    const data = prepareBars(
        Array.from({ length: 10 }, (_, i) => ({
            source: i,
            target: i % 6,
            weight: 1,
        })),
        {},
    );
    it('reserves six slots per group, including absent years', () => {
        expect(barHeight({}, data)).toBe(1140);
        expect(barHeight({ mode: 'stacked' }, data)).toBe(420);
        expect(barHeight({ direction: 'vertical' }, data)).toBe(500);
    });
    it('allows a custom height or the existing aspect ratio', () => {
        expect(barHeight({ sizing: 'fixed', height: 975 }, data)).toBe(975);
        expect(barHeight({ sizing: 'ratio' }, data)).toBe('container');
    });
});

it('keeps every grouped APC label even in a short plot', async () => {
    const options = { labels: true };
    const values = prepareBars(
        Array.from({ length: 60 }, (_, i) => ({
            source: Math.floor(i / 6),
            target: 2020 + (i % 6),
            weight: i === 0 ? 3850000 : 1212.45,
        })),
        options,
    );
    const spec = {
        ...buildBarSpec(options, (k) => k, 'fr'),
        width: 700,
        height: 350,
        data: { values },
    };
    const view = new View(
        parse(compile(spec as unknown as TopLevelSpec).spec),
        { renderer: 'none' },
    ).run();
    try {
        const svg = await view.toSVG();
        expect(svg.match(/>1[\u202f,]212[,.]45<\/text>/g)).toHaveLength(59);
        expect(svg).toMatch(/>3[\u202f,]850[\u202f,]000<\/text>/);
    } finally {
        view.finalize();
    }
});
