// @ts-expect-error TS(1259)
import from from 'from';
// @ts-expect-error TS(2792)
import ezs from '@ezs/core';
// @ts-expect-error TS(2792)
import ezsLodex from '../src';

ezs.use(ezsLodex);

const resourcesExport = {
    uris: ['uid:/b', 'uid:/a'],
    columns: [
        { label: 'Instance', value: 'My site' },
        { label: 'Source resource', value: '' },
    ],
    similarity: {
        label: 'Similarity',
        values: { 'uid:/a': 0.8, 'uid:/b': 0.9 },
    },
};

const input = [
    { uri: 'uid:/a', title: 'A' },
    { uri: 'uid:/c', title: 'C' },
    { uri: 'uid:/b', title: 'B' },
];

const run = (params: any, items: any[] = input): Promise<any[]> =>
    new Promise((resolve, reject) => {
        const res: any[] = [];
        from(items)
            .pipe(ezs('LodexInjectResourcesExport', params))
            .on('data', (data: any) => res.push(data))
            .on('end', () => resolve(res))
            .on('error', reject);
    });

describe('injectResourcesExport', () => {
    it('orders rows as the uri list and adds the columns', async () => {
        // @ts-expect-error TS(2304)
        expect(await run({ resourcesExport })).toEqual([
            {
                uri: 'uid:/b',
                title: 'B',
                Instance: 'My site',
                'Source resource': '',
                Similarity: 0.9,
            },
            {
                uri: 'uid:/a',
                title: 'A',
                Instance: 'My site',
                'Source resource': '',
                Similarity: 0.8,
            },
        ]);
    });

    it('adds no similarity column without similarity', async () => {
        const res = await run({
            resourcesExport: { ...resourcesExport, similarity: undefined },
        });
        // @ts-expect-error TS(2304)
        expect(res).toEqual([
            {
                uri: 'uid:/b',
                title: 'B',
                Instance: 'My site',
                'Source resource': '',
            },
            {
                uri: 'uid:/a',
                title: 'A',
                Instance: 'My site',
                'Source resource': '',
            },
        ]);
    });

    it('gives an empty similarity to a uri without one', async () => {
        const res = await run({
            resourcesExport: {
                ...resourcesExport,
                similarity: { label: 'Similarity', values: { 'uid:/b': 0.9 } },
            },
        });
        // @ts-expect-error TS(2304)
        expect(res.map((row) => row.Similarity)).toEqual([0.9, '']);
        // @ts-expect-error TS(2304)
        expect(res[1]).toHaveProperty('Similarity', '');
    });

    it('passes items through unchanged without resourcesExport', async () => {
        // @ts-expect-error TS(2304)
        expect(await run({})).toEqual(input);
    });
});
