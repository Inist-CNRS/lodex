/** @jest-environment node */
import { View, parse } from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { prepareDonut, buildDonutSpec } from './Donut';
const rows = [
    { id: 'A', value: 30 },
    { _id: 'B', value: '60' },
    { id: 'A', value: 10 },
];
describe('Donut', () => {
    it('supports both identifiers and combines duplicate values', () => {
        const r = prepareDonut(rows);
        expect(r.total).toBe(100);
        expect(r.values.map((v) => [v.id, v.value, v.share])).toEqual([
            ['B', 60, 0.6],
            ['A', 40, 0.4],
        ]);
        expect(r.values[0].start).toBe(0);
        expect(r.values[0].end).toBe(r.values[1].start);
        expect(r.values[1].end).toBeCloseTo(2 * Math.PI);
    });
    it('keeps variants distinct and supports numeric order', () => {
        const r = prepareDonut(
            [
                { id: '10', value: 1 },
                { id: '2', value: 1 },
                { id: 'Springer', value: 2 },
                { id: 'springer', value: 3 },
            ],
            { order: 'asc' },
        );
        expect(r.values.map((v) => v.id).slice(0, 2)).toEqual(['2', '10']);
        expect(r.values).toHaveLength(4);
    });
    it('ignores malformed and zero rows and refuses negative weights', () => {
        expect(
            prepareDonut([null, { id: 'x', value: 0 }, { id: 'y', value: '' }]),
        ).toEqual({ total: 0, skipped: 2, values: [] });
        expect(() => prepareDonut([{ id: 'x', value: -1 }])).toThrow(
            RangeError,
        );
    });
    it('keeps small portions but reserves distinct lanes for external labels', () => {
        const r = prepareDonut(
            Array.from({ length: 50 }, (_, i) => ({ id: String(i), value: 1 })),
            { diameter: 300, minShare: 0, position: 'outside' },
        );
        expect(r.values).toHaveLength(50);
        expect(r.values.filter((v) => v.lane !== null).length).toBeLessThan(50);
        for (const side of [-1, 1]) {
            const v = r.values.filter(
                (x) => x.side === side && x.lane !== null,
            );
            const lanes = v.map((x) => x.lane);
            expect(new Set(lanes).size).toBe(lanes.length);
            expect(lanes.every((x) => x! >= -1 && x! <= 1)).toBe(true);
        }
    });
    it.each(['inside', 'outside'])(
        'renders %s labels and a center total',
        async (position) => {
            const options = {
                position,
                centerText: 'Publications',
                values: true,
            };
            const data = prepareDonut(rows, options);
            const spec = {
                ...buildDonutSpec(options, (k) => k, 'fr'),
                width: 800,
                data: { values: data.values },
            };
            const view = new View(
                parse(compile(spec as unknown as TopLevelSpec).spec),
                { renderer: 'none' },
            ).run();
            try {
                const svg = await view.toSVG();
                expect(
                    svg.match(/aria-roledescription="arc mark"/g),
                ).toHaveLength(2);
                expect(svg).toMatch(/>100<\/text>/);
                expect(svg).toContain('Publications');
                expect(svg).toContain('60,0%');
            } finally {
                view.finalize();
            }
        },
    );
    it('renders a single complete ring', async () => {
        const data = prepareDonut([{ id: 'A', value: 1 }]);
        const spec = {
            ...buildDonutSpec(
                { labels: false, percentages: false, center: false },
                (k) => k,
            ),
            width: 500,
            data: { values: data.values },
        };
        const view = new View(
            parse(compile(spec as unknown as TopLevelSpec).spec),
            { renderer: 'none' },
        ).run();
        try {
            expect(
                (await view.toSVG()).match(/aria-roledescription="arc mark"/g),
            ).toHaveLength(1);
        } finally {
            view.finalize();
        }
    });
});

describe('Donut independent font sizes', () => {
    it('preserves the original rendering when the new settings are missing or invalid', () => {
        const options = { fontSize: 18, legend: true, centerText: 'Corpus' };
        expect(
            buildDonutSpec(
                {
                    ...options,
                    centerValueFontSize: 0,
                    centerTextFontSize: 101,
                    legendFontSize: -1,
                },
                (k) => k,
            ),
        ).toEqual(buildDonutSpec(options, (k) => k));
    });
    it('renders the custom center and legend sizes independently of the slice labels', async () => {
        const options = {
            legend: true,
            centerText: 'Corpus',
            fontSize: 12,
            centerValueFontSize: 25,
            centerTextFontSize: 16,
            legendFontSize: 20,
        };
        const data = prepareDonut(rows, options);
        const spec = {
            ...buildDonutSpec(options, (k) => k),
            width: 800,
            data: { values: data.values },
        };
        const view = new View(
            parse(compile(spec as unknown as TopLevelSpec).spec),
            { renderer: 'none' },
        );
        try {
            const svg = await view.toSVG();
            expect(svg).toMatch(/font-size="25px"[^>]*>100<\/text>/);
            expect(svg).toMatch(/font-size="16px"[^>]*>Corpus<\/text>/);
            expect(svg).toMatch(/font-size="20px"[^>]*>A<\/text>/);
            expect(svg).toMatch(/font-size="12px"/);
        } finally {
            view.finalize();
        }
    });
    it('ignores customization of hidden center and legend', () => {
        const options = { center: false, legend: false };
        expect(
            buildDonutSpec(
                {
                    ...options,
                    centerValueFontSize: 20,
                    centerTextFontSize: 25,
                    legendFontSize: 20,
                },
                (k) => k,
            ),
        ).toEqual(buildDonutSpec(options, (k) => k));
    });
});
