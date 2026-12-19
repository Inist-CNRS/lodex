/** @jest-environment node */
import { parse, View, type Spec } from 'vega';
import { buildWordCloudSpec, type WordCloudArgs } from './WordCloud';

const model = (options: WordCloudArgs = {}) => ({
    ...buildWordCloudSpec(options, (key) => key),
    width: 800,
});

function terms(rows: object[], options: WordCloudArgs = {}) {
    // Exercise the data pipeline without requiring a canvas in Node.
    const view = new View(
        parse({ ...model(options), marks: [] } as unknown as Spec),
        { renderer: 'none' },
    );
    try {
        view.data('table', rows).run();
        return view.data('words').map(({ term, count }) => [term, count]);
    } finally {
        view.finalize();
    }
}

describe('WordCloud', () => {
    it('accepts both distinct identifiers and keeps phrases intact', () => {
        expect(
            terms([
                { id: ' Science ouverte ', value: 2 },
                { _id: 'Science ouverte', value: '3' },
                { id: 'HAL', value: 1 },
                { id: ' ', value: 4 },
                { id: 'invalid', value: 0 },
                { value: 5 },
            ]),
        ).toEqual([
            ['Science ouverte', 5],
            ['HAL', 1],
        ]);
    });
    const publishers = [
        { _id: 'Springer', value: 12 },
        { id: 'springer', value: 5 },
        { id: 'Oxford University Press', value: 3 },
    ];
    it('keeps case variants separate even with legacy settings', () => {
        const legacy = { split: true, lower: true, limit: 80 };
        expect(terms(publishers, legacy)).toEqual([
            ['Springer', 12],
            ['springer', 5],
            ['Oxford University Press', 3],
        ]);
    });
    it('excludes only the exact terms requested', () => {
        expect(terms(publishers, { exclude: 'springer; Press' })).toEqual([
            ['Springer', 12],
            ['Oxford University Press', 3],
        ]);
    });
    it('applies filters before limiting the ranked terms', () => {
        expect(
            terms(
                [
                    { id: 'x', value: 12 },
                    { id: 'abc', value: 2 },
                    { id: 'def', value: 4 },
                    { id: 'ghi', value: 1 },
                ],
                { length: 2, limit: 1 },
            ),
        ).toEqual([['def', 4]]);
        expect(terms([{ id: 'abc', value: 2 }], { threshold: 3 })).toEqual([]);
    });
    it('parses the full Vega spec and keeps settings independent', () => {
        const spec = model({
            tooltip: false,
            colors: '#ffffff',
            angle: 'vertical',
        });
        expect(() => parse(spec as unknown as Spec)).not.toThrow();
        expect(spec.marks[0].encode.update.tooltip?.signal).toEqual('null');
        expect(model().scales[0].range).not.toEqual(['#ffffff']);
        expect(model().marks[0].encode.update.tooltip?.signal).toContain(
            'datum.count',
        );
    });
});
