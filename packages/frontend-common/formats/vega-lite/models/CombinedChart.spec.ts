/** @jest-environment node */
import { View, parse } from 'vega';
import { compile, type TopLevelSpec } from 'vega-lite';
import { prepareCombined, buildCombinedSpec } from './CombinedChart';
const stats = [
    { id: '2021', count: 40, mean: '1500', sum: 60000, median: 1400 },
    { _id: '2023', count: 60, mean: 1800, sum: 108000, median: 1700 },
];
const series = [
    { source: '10', target: 'B', weight: 5 },
    { source: '2', target: 'A', weight: 3 },
    { source: '2', target: 'A', weight: 4 },
    { source: '2', target: 'B', weight: 0 },
    { source: '10', target: 'C', weight: 4 },
    { source: '10', target: 'A', weight: -2 },
];
describe('CombinedChart', () => {
    it('uses count and mean by default and supports statistics from both identifiers', () => {
        const r = prepareCombined(stats);
        expect(r.stats).toBe(true);
        expect(r.selected).toEqual(['count', 'mean']);
        expect(
            r.values.filter((v) => v.role === 'second').map((v) => v.value),
        ).toEqual([1500, null, 1800]);
        expect(
            r.values
                .filter((v) => v.category === '2022')
                .every((v) => v.imputed),
        ).toBe(true);
    });
    it('preserves actual values including zero and negative, sums duplicate crossed pairs and sorts numerically', () => {
        const r = prepareCombined(series);
        expect(r.available).toEqual(['A', 'B', 'C']);
        expect(r.selected).toEqual(['A', 'B']);
        expect(r.values.map((v) => [v.category, v.value])).toEqual([
            ['2', 7],
            ['2', 0],
            ['10', -2],
            ['10', 5],
        ]);
    });
    it('supports exact series names, inversion and descending categories', () => {
        const r = prepareCombined(series, {
            swap: true,
            firstSeries: '10',
            secondSeries: '2',
            order: 'desc',
        });
        expect(r.selected).toEqual(['10', '2']);
        expect(r.values[0].category).toBe('C');
        expect(r.values[0].value).toBe(4);
        expect(prepareCombined(series, { firstSeries: 'a' }).values).toEqual(
            [],
        );
        expect(
            prepareCombined(series, { firstSeries: 'A', secondSeries: 'A' })
                .values,
        ).toEqual([]);
    });
    it('supports missing-value modes without confusing zero with missing', () => {
        expect(
            prepareCombined(stats, { missing: 'connect' }).values,
        ).toHaveLength(4);
        expect(
            prepareCombined(stats, { missing: 'zero' })
                .values.filter((v) => v.imputed)
                .map((v) => v.value),
        ).toEqual([0, 0]);
        expect(
            prepareCombined(stats, { order: 'desc' }).values[0].category,
        ).toBe('2023');
    });
    it('supports alternate statistics and refuses duplicate statistics rather than summing averages', () => {
        expect(
            prepareCombined(stats, {
                firstSeries: 'median',
                secondSeries: 'mean',
            }).values[0].value,
        ).toBe(1400);
        expect(
            prepareCombined(stats, {
                firstSeries: 'count',
                secondSeries: 'sum',
            }).values[1].value,
        ).toBe(60000);
        expect(() => prepareCombined([stats[0], stats[0]])).toThrow(
            'cc_duplicate',
        );
    });
    it('does not coerce missing, blank or boolean data to zero', () => {
        expect(
            prepareCombined([
                null,
                { source: '1', target: 'A', weight: true },
                { source: '1', target: 'B', weight: '' },
                { source: '1', target: 'C', weight: null },
            ]).values,
        ).toEqual([]);
    });
    it.each([
        ['bar', 'line', 'independent'],
        ['line', 'bar', 'independent'],
        ['bar', 'point', 'shared'],
        ['bar', 'bar', 'shared'],
        ['line', 'line', 'shared'],
    ])(
        'compiles and renders %s / %s on %s axes',
        async (firstMark, secondMark, axes) => {
            const options = {
                firstMark,
                secondMark,
                axes,
                firstTitle: 'Documents',
                secondTitle: 'APC moyen',
                secondUnit: '€',
            };
            const prepared = prepareCombined(stats, options);
            const spec = {
                ...buildCombinedSpec(options, prepared, (k) => k, 'fr'),
                width: 650,
                height: 350,
                data: { values: prepared.values },
            };
            const compiled = compile(spec as unknown as TopLevelSpec).spec;
            const view = new View(parse(compiled), { renderer: 'none' }).run();
            const svg = await view.toSVG();
            expect(svg).toContain('Documents');
            expect(svg).toContain('APC moyen');
            expect(svg).toContain('2022');
            if (axes === 'independent') expect(svg).toContain('€');
            expect(
                compiled.scales?.filter((s) => /(^|_)y$/.test(s.name)),
            ).toHaveLength(axes === 'independent' ? 2 : 1);
            view.finalize();
        },
    );
});

describe('CombinedChart font sizes', () => {
    it('preserves the original defaults and skips hidden legends', () => {
        const prepared = prepareCombined(stats);
        const spec = buildCombinedSpec({}, prepared, (key) => key);
        expect(spec.config).not.toHaveProperty('axis');
        expect(spec.config).not.toHaveProperty('legend');
        const hidden = buildCombinedSpec(
            { legend: false, legendFontSize: 20 },
            prepared,
            (key) => key,
        );
        expect(hidden.config).not.toHaveProperty('legend');
    });

    it.each(['shared', 'independent'])(
        'renders custom sizes with %s axes',
        async (axes) => {
            const options = {
                axes,
                axisLabelFontSize: 17,
                legendFontSize: 23,
                firstTitle: 'Documents',
                secondTitle: 'APC',
            };
            const prepared = prepareCombined(stats, options);
            const model = buildCombinedSpec(options, prepared, (key) => key);
            const view = new View(
                parse(
                    compile({
                        ...model,
                        data: { values: prepared.values },
                        width: 650,
                        height: 350,
                    } as unknown as TopLevelSpec).spec,
                ),
                { renderer: 'none' },
            );
            try {
                const svg = await view.toSVG();
                expect(svg).toMatch(/font-size="17px"[^>]*>2021<\/text>/);
                expect(svg).toMatch(/font-size="23px"[^>]*>APC<\/text>/);
            } finally {
                view.finalize();
            }
        },
    );
});
