/** @jest-environment node */
import { parse, View, type Spec } from 'vega';
import RadarChart from './RadarChart';
import { MONOCHROMATIC_DEFAULT_COLORSET } from '../../utils/colorUtils';

describe('RadarChart', () => {
    it('Test Color', function () {
        const radarChart = new RadarChart();
        // @ts-expect-error TS2339
        expect(radarChart.colors).toStrictEqual(
            MONOCHROMATIC_DEFAULT_COLORSET.split(' '),
        );
    });

    it('Test Tooltip', function () {
        const radarChart = new RadarChart();
        // @ts-expect-error TS2339
        expect(radarChart.tooltip).toStrictEqual({
            toggle: false,
            category: {
                title: 'Category',
            },
            value: {
                title: 'Value',
            },
        });

        radarChart.setTooltip(true);
        radarChart.setTooltipCategory('TestCategory');
        radarChart.setTooltipValue('TestValue');

        // @ts-expect-error TS2339
        expect(radarChart.tooltip).toStrictEqual({
            toggle: true,
            category: {
                title: 'TestCategory',
            },
            value: {
                title: 'TestValue',
            },
        });
    });

    it('build', function () {
        const radarChart = new RadarChart();
        expect(radarChart.buildSpec(400)).toStrictEqual({
            $schema: 'https://vega.github.io/schema/vega/v5.json',
            background: 'transparent',
            autosize: {
                contains: 'padding',
                type: 'none',
            },
            data: [
                {
                    name: 'table',
                    values: [],
                },
                {
                    name: '_ids',
                    source: 'table',
                    transform: [
                        {
                            groupby: ['_id'],
                            type: 'aggregate',
                        },
                    ],
                },
            ],
            encode: {
                enter: {
                    x: {
                        signal: 'radius',
                    },
                    y: {
                        signal: 'radius',
                    },
                },
            },
            height: 304,
            marks: [
                {
                    from: {
                        facet: {
                            data: 'table',
                            groupby: ['category'],
                            name: 'facet',
                        },
                    },
                    marks: [
                        {
                            encode: {
                                enter: {
                                    fill: {
                                        field: 'category',
                                        scale: 'color',
                                    },
                                    fillOpacity: {
                                        value: 0.1,
                                    },
                                    interpolate: {
                                        value: 'linear-closed',
                                    },
                                    stroke: {
                                        field: 'category',
                                        scale: 'color',
                                    },
                                    strokeWidth: {
                                        value: 1,
                                    },
                                    x: {
                                        signal: "scale('radial', datum.value) * cos(scale('angular', datum._id))",
                                    },
                                    y: {
                                        signal: "scale('radial', datum.value) * sin(scale('angular', datum._id))",
                                    },
                                },
                            },
                            from: {
                                data: 'facet',
                            },
                            name: 'category-line',
                            type: 'line',
                        },
                        {
                            encode: {
                                enter: {
                                    align: {
                                        value: 'center',
                                    },
                                    baseline: {
                                        value: 'middle',
                                    },
                                    fill: {
                                        value: 'black',
                                    },
                                    text: {
                                        signal: 'datum.datum.value',
                                    },
                                    x: {
                                        signal: 'datum.x',
                                    },
                                    y: {
                                        signal: 'datum.y',
                                    },
                                },
                            },
                            from: {
                                data: 'category-line',
                            },
                            name: 'value-text',
                            type: 'text',
                        },
                    ],
                    name: 'categories',
                    type: 'group',
                    zindex: 1,
                },
                {
                    encode: {
                        enter: {
                            stroke: {
                                value: 'lightgray',
                            },
                            strokeWidth: {
                                value: 1,
                            },
                            x: {
                                value: 0,
                            },
                            x2: {
                                signal: "radius * cos(scale('angular', datum._id))",
                            },
                            y: {
                                value: 0,
                            },
                            y2: {
                                signal: "radius * sin(scale('angular', datum._id))",
                            },
                        },
                    },
                    from: {
                        data: '_ids',
                    },
                    name: 'radial-grid',
                    type: 'rule',
                    zindex: 0,
                },
                {
                    encode: {
                        enter: {
                            align: [
                                {
                                    test: "abs(scale('angular', datum._id)) > PI / 2",
                                    value: 'right',
                                },
                                {
                                    value: 'left',
                                },
                            ],
                            baseline: [
                                {
                                    test: "scale('angular', datum._id) > 0",
                                    value: 'top',
                                },
                                {
                                    test: "scale('angular', datum._id) == 0",
                                    value: 'middle',
                                },
                                {
                                    value: 'bottom',
                                },
                            ],
                            fill: {
                                value: 'black',
                            },
                            fontWeight: {
                                value: 'bold',
                            },
                            text: {
                                field: '_id',
                            },
                            x: {
                                signal: "(radius + 5) * cos(scale('angular', datum._id))",
                            },
                            y: {
                                signal: "(radius + 5) * sin(scale('angular', datum._id))",
                            },
                        },
                    },
                    from: {
                        data: '_ids',
                    },
                    name: '_id-label',
                    type: 'text',
                    zindex: 1,
                },
                {
                    encode: {
                        enter: {
                            interpolate: {
                                value: 'linear-closed',
                            },
                            stroke: {
                                value: 'lightgray',
                            },
                            strokeWidth: {
                                value: 1,
                            },
                            x: {
                                field: 'x2',
                            },
                            y: {
                                field: 'y2',
                            },
                        },
                    },
                    from: {
                        data: 'radial-grid',
                    },
                    name: 'outer-line',
                    type: 'line',
                },
            ],
            padding: {
                bottom: 0,
                left: 120,
                right: 120,
                top: 20,
            },
            scales: [
                {
                    domain: {
                        data: 'table',
                        field: '_id',
                    },
                    name: 'angular',
                    padding: 0.5,
                    range: {
                        signal: '[-PI, PI]',
                    },
                    type: 'point',
                },
                {
                    domain: {
                        data: 'table',
                        field: 'value',
                    },
                    domainMin: 0,
                    name: 'radial',
                    nice: false,
                    range: {
                        signal: '[0, radius]',
                    },
                    type: 'linear',
                    zero: true,
                },
                {
                    domain: {
                        data: 'table',
                        field: 'category',
                    },
                    name: 'color',
                    range: ['#2b83ba'],
                    type: 'ordinal',
                },
            ],
            signals: [
                {
                    name: 'radius',
                    update: 'width / 2',
                },
            ],
            width: 376,
        });
    });
});

describe('RadarChart font sizes', () => {
    it('adjusts category labels without altering the existing value marks', () => {
        const chart = new RadarChart();
        const original = JSON.parse(JSON.stringify(chart.buildSpec(500)));
        chart.setLabelFontSize(18);
        const spec = chart.buildSpec(500);
        expect(
            spec.marks.find(
                (mark: { name: string }) => mark.name === '_id-label',
            ).encode.enter.fontSize,
        ).toEqual({ value: 18 });
        expect(
            spec.marks
                .find((mark: { name: string }) => mark.name === 'categories')
                .marks.find(
                    (mark: { name: string }) => mark.name === 'value-text',
                ).encode.enter.fontSize,
        ).toBeUndefined();
        chart.setLabelFontSize();
        expect(chart.buildSpec(500)).toStrictEqual(original);
    });
});

describe('RadarChart displayed values', () => {
    const rows = [
        { _id: 'A', value: 42, category: 0 },
        { _id: 'B', value: 100, category: 0 },
        { _id: 'C', value: 0, category: 0 },
        { _id: 'D', value: 55, category: 0 },
        { _id: 'E', value: 13.5, category: 0 },
    ];

    it.each([undefined, false, true])(
        'renders the requested visibility (%s) and independent font sizes',
        async (showValues) => {
            const chart = new RadarChart();
            chart.setLabelFontSize(15);
            chart.setShowValues(showValues, 18);
            chart.setTooltip(true);
            const spec = chart.buildSpec(750);
            const valueMark = spec.marks
                .find((mark: { name: string }) => mark.name === 'categories')
                .marks.find(
                    (mark: { name: string }) => mark.name === 'value-text',
                );
            expect(valueMark.encode.enter.tooltip.signal).toContain(
                'datum.value',
            );
            const view = new View(parse(spec as Spec), { renderer: 'none' });
            try {
                view.data('table', rows);
                const svg = await view.toSVG();
                for (const row of rows) {
                    const value = String(row.value).replace('.', '\\.');
                    expect(svg).toMatch(
                        new RegExp(
                            `<text[^>]*font-size="18px"[^>]*opacity="${showValues ? 1 : 0}"[^>]*>${value}</text>`,
                        ),
                    );
                    expect(svg).toMatch(
                        new RegExp(
                            `<text[^>]*font-size="15px"[^>]*>${row._id}</text>`,
                        ),
                    );
                }
            } finally {
                view.finalize();
            }
        },
    );

    it('can reset the value font size and hide labels again', () => {
        const chart = new RadarChart();
        chart.setShowValues(true, 21);
        chart.setShowValues(false);
        const mark = chart
            .buildSpec(500)
            .marks.find((mark: { name: string }) => mark.name === 'categories')
            .marks.find((mark: { name: string }) => mark.name === 'value-text');
        expect(mark.encode.enter.fontSize).toEqual({ value: 11 });
        expect(mark.encode.enter.opacity).toEqual({ value: 0 });
    });
});
