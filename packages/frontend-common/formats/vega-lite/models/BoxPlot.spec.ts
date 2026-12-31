import { buildBoxPlotSpec } from './BoxPlot';

const translate = (key: string) => key;

describe('buildBoxPlotSpec', () => {
    it('uses the routine order, whiskers and quartiles without recomputing them', () => {
        const spec = buildBoxPlotSpec({}, translate);
        expect(spec.encoding.y).toMatchObject({ field: 'id', sort: null });
        expect(spec.layer.map((layer) => layer.encoding)).toMatchObject([
            { x: { field: 'lowerWhisker' }, x2: { field: 'upperWhisker' } },
            { x: { field: 'lowerWhisker' } },
            { x: { field: 'upperWhisker' } },
            { x: { field: 'q1' }, x2: { field: 'q3' } },
            { x: { field: 'median' } },
            { x: { field: 'mean' } },
        ]);
    });

    it('flips both ends of each range and hides the mean and tooltips', () => {
        const spec = buildBoxPlotSpec(
            {
                flipAxis: true,
                showMean: false,
                tooltip: false,
                valueTitle: 'Citations',
                color: '#abcdef',
            },
            translate,
        );
        expect(spec.encoding.x).toMatchObject({ field: 'id' });
        expect(spec.encoding.tooltip).toBeNull();
        expect(spec.layer).toHaveLength(5);
        expect(spec.layer[0].encoding).toMatchObject({
            y: { field: 'lowerWhisker', title: 'Citations' },
            y2: { field: 'upperWhisker' },
        });
        expect(spec.layer[3]).toMatchObject({
            mark: { color: '#abcdef' },
            encoding: { y: { field: 'q1' }, y2: { field: 'q3' } },
        });
    });

    it('expands outliers only in their own layer', () => {
        const spec = buildBoxPlotSpec({ showOutliers: true }, translate);
        expect(spec.layer.at(-1)).toMatchObject({
            transform: [{ flatten: ['outliers'], as: ['outlier'] }],
            encoding: { x: { field: 'outlier' } },
        });
        expect(
            spec.layer.slice(0, -1).every((layer) => !('transform' in layer)),
        ).toBe(true);
        expect(spec.encoding.tooltip).toContainEqual({
            field: 'outlierCount',
            type: 'quantitative',
            title: 'boxplot_outlierCount',
        });
    });
});

describe('BoxPlot font sizes', () => {
    it.each([false, true])(
        'adjusts both axis labels with flipAxis = %s',
        (flipAxis) => {
            expect(
                buildBoxPlotSpec({ flipAxis, axisLabelFontSize: 18 }, translate)
                    .config.axis,
            ).toEqual({ labelFontSize: 18, titleFontSize: 13 });
        },
    );
    it.each([undefined, 0, -5, 101, NaN, 1.5])(
        'keeps the existing default for an invalid or unset size %s',
        (axisLabelFontSize) => {
            expect(
                buildBoxPlotSpec({ axisLabelFontSize }, translate).config.axis,
            ).toEqual({ labelFontSize: 12, titleFontSize: 13 });
        },
    );
});
