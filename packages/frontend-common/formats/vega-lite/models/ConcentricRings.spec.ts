/** @jest-environment node */
import { View, parse } from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { prepareRings, buildRingSpec } from './ConcentricRings';
const rows = [
    { source: 'A', target: 'X', weight: 20 },
    { source: 'B', target: 'X', weight: 10 },
    { source: 'A', target: 'Y', weight: '30' },
    { source: 'A', target: 'X', weight: 15 },
    { source: 'B', target: 'Z', weight: 25 },
];
describe('ConcentricRings', () => {
    it('aggregates duplicates and uses dynamic nested categories', () => {
        const result = prepareRings(rows);
        expect(result.total).toBe(100);
        expect(
            result.values
                .filter((v) => v.level === 1)
                .map((v) => [v.source, v.weight]),
        ).toEqual([
            ['A', 65],
            ['B', 35],
        ]);
        expect(
            result.values
                .filter((v) => v.level === 2)
                .map((v) => [v.source, v.target, v.weight]),
        ).toEqual([
            ['A', 'X', 35],
            ['A', 'Y', 30],
            ['B', 'Z', 25],
            ['B', 'X', 10],
        ]);
        expect(result.values.filter((v) => v.level === 0)).toHaveLength(1);
    });
    it.each([false, true])(
        'aligns the angles of the two rings (swap: %s)',
        (swap) => {
            const { values } = prepareRings(rows, { swap });
            const parents = values.filter((v) => v.level === 1);
            expect(parents[0].start).toBe(0);
            expect(parents[parents.length - 1]?.end).toBeCloseTo(2 * Math.PI);
            for (const parent of parents) {
                const children = values.filter(
                    (v) => v.level === 2 && v.source === parent.source,
                );
                expect(children[0].start).toBe(parent.start);
                expect(children[children.length - 1]?.end).toBe(parent.end);
                expect(
                    children.reduce((a, b) => a + b.parentShare, 0),
                ).toBeCloseTo(1);
                for (let i = 1; i < children.length; i++)
                    expect(children[i - 1].end).toBe(children[i].start);
            }
        },
    );
    it('keeps capitalization, expressions, and boolean categories', () => {
        const { values } = prepareRings([
            { source: 'Springer', target: true, weight: 1 },
            { source: 'springer', target: false, weight: 2 },
            { source: 'Science ouverte', target: 'Gold', weight: 3 },
        ]);
        expect(
            values
                .filter((v) => v.level === 2)
                .map((v) => [v.source, v.target]),
        ).toEqual([
            ['Science ouverte', 'Gold'],
            ['springer', 'false'],
            ['Springer', 'true'],
        ]);
    });
    it('ignores malformed and zero rows, rejects negative amounts', () => {
        expect(
            prepareRings([
                null,
                { source: 'A', target: 'B', weight: '' },
                { source: 'A', target: 'B', weight: 0 },
            ]),
        ).toEqual({ values: [], total: 0, skipped: 2 });
        expect(() =>
            prepareRings([{ source: 'A', target: 'B', weight: -1 }]),
        ).toThrow(RangeError);
    });
    it.each([
        {},
        { swap: true, legend: true, values: true },
        { center: false, labels: false, percentages: false, tooltip: false },
    ])('compiles and draws both rings with %j', async (options) => {
        const { values } = prepareRings(rows, options);
        const spec = {
            ...buildRingSpec(options, (k) => k, 'fr'),
            width: 600,
            data: { values },
        };
        const view = new View(
            parse(compile(spec as unknown as TopLevelSpec).spec),
            { renderer: 'none' },
        ).run();
        try {
            const svg = await view.toSVG();
            expect(svg.match(/aria-roledescription="arc mark"/g)).toHaveLength(
                values.length - 1,
            );
            if (options.center !== false) expect(svg).toMatch(/>100<\/text>/);
        } finally {
            view.finalize();
        }
    });
    it('renders a full circle for a single category', async () => {
        const { values } = prepareRings([
            { source: 'A', target: 'X', weight: 1 },
        ]);
        const spec = {
            ...buildRingSpec({}, (k) => k),
            width: 500,
            data: { values },
        };
        const view = new View(
            parse(compile(spec as unknown as TopLevelSpec).spec),
            { renderer: 'none' },
        ).run();
        try {
            expect(
                (await view.toSVG()).match(/aria-roledescription="arc mark"/g),
            ).toHaveLength(2);
        } finally {
            view.finalize();
        }
    });
});

describe('ConcentricRings independent font sizes', () => {
    it('preserves the original rendering when the new settings are missing or invalid', () => {
        const options = { fontSize: 18, legend: true, centerText: 'Corpus' };
        expect(
            buildRingSpec(
                {
                    ...options,
                    centerValueFontSize: 0,
                    centerTextFontSize: 101,
                    legendFontSize: -1,
                },
                (k) => k,
            ),
        ).toEqual(buildRingSpec(options, (k) => k));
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
        const data = prepareRings(rows, options);
        const spec = {
            ...buildRingSpec(options, (k) => k),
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
            buildRingSpec(
                {
                    ...options,
                    centerValueFontSize: 20,
                    centerTextFontSize: 25,
                    legendFontSize: 20,
                },
                (k) => k,
            ),
        ).toEqual(buildRingSpec(options, (k) => k));
    });
});
