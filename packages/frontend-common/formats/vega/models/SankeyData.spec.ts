/** @jest-environment node */
import { parse, View, type Spec } from 'vega';
import { buildSankeySpec } from './Sankey';
import { groupSankeyPaths } from './SankeyData';

const node = (path: string, value: number) => {
    const id = path.split('/');
    return {
        id,
        label: id[id.length - 1],
        parent: id.length > 1 ? id.slice(0, -1) : null,
        level: id.length - 1,
        value,
        documentCount: value,
    };
};
const rows = [
    node('A', 15),
    node('B', 8),
    node('A/X', 10),
    node('A/Y', 3),
    node('A/Z', 2),
    node('B/X', 7),
    node('B/Y', 1),
    node('A/Y/T', 2),
    node('A/Z/T', 2),
];
describe('Sankey display limits', () => {
    it('keeps totals per level, distinct parent paths and partial paths', () => {
        const data = groupSankeyPaths(
            [...rows].reverse(),
            { minOccurrences: 4 },
            'Autres',
        );
        expect(data.filter((d) => d.label === 'Autres')).toEqual(
            expect.arrayContaining([
                { ...node('A/Autres', 5), documentCount: null },
                node('B/Autres', 1),
                { ...node('A/Autres/Autres', 4), documentCount: null },
            ]),
        );
        for (const level of [0, 1, 2]) {
            const sum = (items: typeof data) =>
                items.reduce(
                    (n, row) => n + (row.level === level ? row.value : 0),
                    0,
                );
            expect(sum(data)).toBe(sum(rows));
        }
    });
    it('retains the top named nodes and truncates depth', () => {
        const data = groupSankeyPaths(
            rows,
            { maxNodes: 1, maxLevels: 2 },
            'Autres',
        );
        expect(data.map((d) => d.id.join('/'))).toEqual([
            'A',
            'Autres',
            'A/X',
            'A/Autres',
            'Autres/Autres',
        ]);
        expect(data.find((d) => d.label === 'X')?.value).toBe(10);
    });
    it('preserves actual labels and unfiltered data', () => {
        expect(groupSankeyPaths(rows, {}, 'Autres')).toEqual(rows);
        expect(
            groupSankeyPaths(
                [node('Autres', 10), node('B', 1)],
                { minOccurrences: 2 },
                'Autres',
            ).map((d) => d.label),
        ).toEqual(['Autres', 'Autres (2)']);
    });
    it('keeps the selected aggregate and its ancestors consistent in Vega', () => {
        const model = buildSankeySpec(
            { nodeWidth: 24, flowOpacity: 45 },
            (key) => key,
        );
        const view = new View(
            parse({ ...model, width: 800 } as unknown as Spec),
            { renderer: 'none' },
        );
        view.data(
            'table',
            groupSankeyPaths(rows, { minOccurrences: 4 }, 'Autres'),
        ).run();
        expect(view.signal('barWidth')).toBe(24);
        expect(view.signal('flowOpacity')).toBe(0.45);
        expect(
            view
                .data('nodes')
                .filter((row) => row.idx === 1)
                .map((row) => row.py0),
        ).toEqual([0, 0, 0]);
        const sel = view
            .data('nodes')
            .find(
                (row) =>
                    row.level === 1 && row.name === 'Autres' && row.dom === 'A',
            );
        expect(sel).toBeDefined();
        view.signal('sel', sel).run();
        expect(view.data('nodes').map((row) => row.total)).toEqual([5, 5, 4]);
        expect(
            view
                .data('nodes')
                .every((row) => row.visibleDocumentCount === null),
        ).toBe(true);
        view.finalize();
    });
});
