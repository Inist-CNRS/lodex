/** @jest-environment node */
import { View, parse } from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { buildLineChartSpec, prepareLineData } from './LineChart';

const rows = [
    { source: '2022', target: 'A', weight: '5' },
    { source: '2020', target: 'B', weight: 2 },
    { source: '2020', target: 'A', weight: 3 },
];

describe('LineChart', () => {
    it('orders numeric categories and accepts both forms of id', () => {
        const data = prepareLineData([
            { id: '10', value: 1 },
            { _id: '2', value: 0 },
            { id: '1', value: '5.5' },
            { id: '3', value: null },
        ]);
        expect(data.multiple).toBe(false);
        expect(data.values.map((p) => [p._id, p.value])).toEqual([
            ['1', 5.5],
            ['2', 0],
            ['10', 1],
        ]);
    });
    it('swaps dimensions and preserves the order returned by the routine', () => {
        const data = prepareLineData(
            [
                { source: 'A', target: '2022', weight: 7 },
                { source: 'A', target: '2020', weight: 5 },
            ],
            { swap: true, order: 'input' },
        );
        expect(data.values.map((p) => [p._id, p.series])).toEqual([
            ['2022', 'A'],
            ['2020', 'A'],
        ]);
    });
    it('never fills missing years by default', () => {
        expect(prepareLineData(rows).values).toHaveLength(3);
    });
    it.each([
        ['zero', 0],
        ['gap', null],
    ] as const)(
        'handles missing years in every series with %s',
        (missing, expected) => {
            const data = prepareLineData(rows, { missing, order: 'desc' });
            expect(data.values).toHaveLength(6);
            expect(data.values[0]._id).toBe('2022');
            expect(
                data.values.filter((p) => p._id === '2021').map((p) => p.value),
            ).toEqual([expected, expected]);
        },
    );
    it('does not turn blank weights into zero and groups repeated pairs', () => {
        expect(
            prepareLineData([
                ...rows,
                rows[0],
                { source: '2023', target: 'B', weight: '' },
            ]).values.map((p) => p.value),
        ).toEqual([3, 2, 10]);
    });
    it.each([false, true])(
        'renders separate series without stacking (area = %s)',
        async (area) => {
            const { values, multiple } = prepareLineData(rows, {
                missing: 'zero',
            });
            const model = buildLineChartSpec({ area }, multiple, (key) => key);
            const spec = {
                ...model,
                width: 600,
                height: 300,
                data: { values },
            } as TopLevelSpec;
            const view = new View(parse(compile(spec).spec), {
                renderer: 'none',
            });
            try {
                const svg = await view.toSVG();
                expect(view.scale('x').domain()).toEqual([
                    '2020',
                    '2021',
                    '2022',
                ]);
                expect(svg).not.toContain('NaN');
                expect(
                    svg.match(/aria-roledescription="line mark"/g),
                ).toHaveLength(2);
                expect(
                    svg.match(/aria-roledescription="area mark"/g) ?? [],
                ).toHaveLength(area ? 2 : 0);
                expect(model.encoding.y.stack).toBeNull();
            } finally {
                view.finalize();
            }
        },
    );
});

describe('LineChart font sizes', () => {
    it('preserves the original config without custom sizes', () => {
        const spec = buildLineChartSpec({}, true, (key) => key);
        expect(spec.config).not.toHaveProperty('axis');
        expect(spec.config).not.toHaveProperty('legend');
    });

    it.each([false, true])(
        'renders custom sizes with area = %s',
        async (area) => {
            const { values, multiple } = prepareLineData(rows);
            const model = buildLineChartSpec(
                { area, axisLabelFontSize: 17, legendFontSize: 23 },
                multiple,
                (key) => key,
            );
            const view = new View(
                parse(
                    compile({
                        ...model,
                        data: { values },
                        width: 600,
                        height: 300,
                    } as TopLevelSpec).spec,
                ),
                { renderer: 'none' },
            );
            try {
                const svg = await view.toSVG();
                expect(svg).toMatch(/font-size="17px"[^>]*>2020<\/text>/);
                expect(svg).toMatch(/font-size="23px"[^>]*>A<\/text>/);
            } finally {
                view.finalize();
            }
        },
    );

    it('ignores a legend size when the legend is disabled or absent', () => {
        expect(
            buildLineChartSpec(
                { legend: false, legendFontSize: 20 },
                true,
                (key) => key,
            ).config,
        ).not.toHaveProperty('legend');
        expect(
            buildLineChartSpec({ legendFontSize: 20 }, false, (key) => key)
                .config,
        ).not.toHaveProperty('legend');
    });
});
