/** @jest-environment node */
import { parse, View, type Spec } from 'vega';
import { buildSankeySpec } from './Sankey';

const translate = (key: string) => key;
describe('Sankey', () => {
    it('keeps the hierarchy and counts distinct documents separately from flows', () => {
        const model = buildSankeySpec(
            { levelTitles: 'Domain; Topic' },
            translate,
        );
        const spec = { ...model, width: 800 } as unknown as Spec;
        const view = new View(parse(spec), { renderer: 'none' });
        const rows = ['A', 'B'].flatMap((label) => [
            {
                id: [label],
                parent: null,
                level: 0,
                label,
                value: 12,
                documentCount: 9,
            },
            {
                id: [label, 'X'],
                parent: [label],
                level: 1,
                label: 'X',
                value: 8,
                documentCount: 6,
            },
        ]);
        view.data('table', rows).run();
        expect(view.data('links')).toHaveLength(2);
        expect(view.data('levelHeaders').map((row) => row.label)).toEqual([
            'Domain',
            'Topic',
        ]);
        const selected = view.data('nodes').find((row) => row.name === 'X');
        view.signal('hover', selected).run();
        expect(view.data('nodes').filter((row) => row.related)).toHaveLength(2);
        view.signal('hover', null).signal('sel', selected).run();
        expect(view.data('links')).toHaveLength(1);
        expect(view.data('nodes').find((row) => row.level === 0)).toMatchObject(
            { total: 8, visibleDocumentCount: 6 },
        );
        view.signal('sel', null).run();
        expect(view.data('nodes')).toHaveLength(4);
        expect(view.data('links')).toHaveLength(2);
        view.finalize();
    });
    it('isolates display settings between chart instances', () => {
        const custom = buildSankeySpec(
            { height: 600, labels: false, legend: false, colors: '#abcdef' },
            translate,
        );
        expect(custom.signals.find((s) => s.name === 'labels')?.value).toBe(
            false,
        );
        expect(custom.scales[1].range).toEqual(['#abcdef']);
        expect(custom.legends).toHaveLength(0);
        expect(buildSankeySpec({}, translate).legends).toHaveLength(1);
    });
});
