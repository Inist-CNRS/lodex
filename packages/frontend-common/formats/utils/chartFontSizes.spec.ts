import { chartFontConfig, isValidChartFontSize } from './chartFontSizes';

describe('chart font sizes', () => {
    it.each([undefined, 0, -1, 101, NaN, Infinity, 4.5])(
        'rejects invalid or missing values: %s',
        (size) => {
            expect(isValidChartFontSize(size)).toBe(false);
            expect(chartFontConfig(size, size)).toEqual({});
        },
    );
    it.each([1, 10, 100])(
        'accepts integer sizes within the range: %s',
        (size) => {
            expect(isValidChartFontSize(size)).toBe(true);
        },
    );
    it('applies each setting independently', () => {
        expect(chartFontConfig(14, 20)).toEqual({
            axis: { labelFontSize: 14 },
            legend: { labelFontSize: 20 },
        });
        expect(chartFontConfig(14)).toEqual({ axis: { labelFontSize: 14 } });
        expect(chartFontConfig(undefined, 20)).toEqual({
            legend: { labelFontSize: 20 },
        });
    });
});
