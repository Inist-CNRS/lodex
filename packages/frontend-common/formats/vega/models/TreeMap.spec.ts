import TreeMap from './TreeMap';

describe('TreeMap font sizes', () => {
    it.each([false, true])(
        'sets the label size for hierarchy = %s',
        (hierarchy) => {
            const chart = new TreeMap();
            chart.setHierarchy(hierarchy);
            chart.setThirdTooltip(hierarchy);
            const original = JSON.parse(JSON.stringify(chart.buildSpec(500)));
            chart.setLabelFontSize(18);
            const spec = chart.buildSpec(500);
            expect(
                spec.marks.find(
                    (mark: { type: string }) => mark.type === 'text',
                ).encode.enter.fontSize,
            ).toEqual({ value: 18 });
            chart.setLabelFontSize();
            expect(chart.buildSpec(500)).toStrictEqual(original);
            chart.setLabelFontSize(101);
            expect(chart.buildSpec(500)).toStrictEqual(original);
        },
    );
});
