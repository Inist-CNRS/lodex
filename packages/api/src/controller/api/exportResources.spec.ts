import { Overview } from '@lodex/common';
import { buildResourcesExport, exportResourcesSchema } from './exportResources';

const labels = {
    instance: 'Instance',
    instanceLink: 'Instance link',
    resource: 'Source resource',
    resourceLink: 'Source resource link',
    exportDate: 'Export date',
    similarity: 'Similarity',
};
const now = new Date('2026-12-01T10:00:00Z');
const host = 'https://fallback.lodex.fr';

const makeCtx = (overrides: any = {}) => ({
    tenant: 'demo',
    request: { header: { origin: 'https://lodex.fr' } },
    field: {
        findOne: jest.fn(async (q: any) =>
            q.overview === Overview.DATASET_TITLE ? { name: 'dsTitle' } : null,
        ),
        findResourceTitle: jest.fn(async () => ({ name: 'title' })),
        findSubResourceTitles: jest.fn(async () => []),
        findAll: jest.fn(async () => [{ name: 'title', label: 'Title' }]),
    },
    publishedCharacteristic: {
        findLastVersion: jest.fn(async () => ({ dsTitle: 'My site' })),
    },
    publishedDataset: {
        findByUri: jest.fn(async () => ({
            uri: 'uid:/cur',
            versions: [{ title: 'Old' }, { title: 'Current' }],
        })),
    },
    ...overrides,
});

describe('buildResourcesExport', () => {
    it('builds the columns with the resource', async () => {
        const body = {
            uris: ['uid:/a'],
            resourceUri: 'uid:/cur',
            similarities: { 'uid:/a': 0.8 },
            labels,
        };
        expect(await buildResourcesExport(makeCtx(), body, host, now)).toEqual({
            uris: ['uid:/a'],
            columns: [
                { label: 'Instance', value: 'My site' },
                {
                    label: 'Instance link',
                    value: 'https://lodex.fr/instance/demo',
                },
                { label: 'Source resource', value: 'Current' },
                {
                    label: 'Source resource link',
                    value: 'https://lodex.fr/instance/demo/uid:/cur',
                },
                { label: 'Export date', value: '2026-12-01T10:00:00.000Z' },
            ],
            similarity: { label: 'Similarity', values: { 'uid:/a': 0.8 } },
        });
    });

    it('leaves the source resource columns empty without resourceUri', async () => {
        const result = await buildResourcesExport(
            makeCtx(),
            { uris: ['uid:/a'], labels },
            host,
            now,
        );
        expect(result.columns[2].value).toBe('');
        expect(result.columns[3].value).toBe('');
        expect(result).not.toHaveProperty('similarity');
    });

    it('leaves the source resource columns empty when it is not found', async () => {
        const ctx = makeCtx();
        ctx.publishedDataset.findByUri = jest.fn(async () => null);
        const result = await buildResourcesExport(
            ctx,
            { uris: ['uid:/a'], resourceUri: 'uid:/x', labels },
            host,
            now,
        );
        expect(result.columns[2].value).toBe('');
        expect(result.columns[3].value).toBe('');
    });

    it('falls back to the host without an Origin header', async () => {
        const result = await buildResourcesExport(
            makeCtx({ request: { header: {} } }),
            { uris: ['uid:/a'], labels },
            host,
            now,
        );
        expect(result.columns[1].value).toBe(
            'https://fallback.lodex.fr/instance/demo',
        );
    });

    it('falls back to the host when the Origin header is "null"', async () => {
        const result = await buildResourcesExport(
            makeCtx({ request: { header: { origin: 'null' } } }),
            { uris: ['uid:/a'], labels },
            host,
            now,
        );
        expect(result.columns[1].value).toBe(
            'https://fallback.lodex.fr/instance/demo',
        );
    });

    it('renames a column that has the label of a field', async () => {
        const ctx = makeCtx();
        ctx.field.findAll = jest.fn(async () => [
            { name: 'abcd', label: 'Instance' },
            { name: 'efgh', label: 'Similarity' },
        ]);
        const result = await buildResourcesExport(
            ctx,
            { uris: ['uid:/a'], similarities: { 'uid:/a': 0.8 }, labels },
            host,
            now,
        );
        expect(result.columns.map(({ label }) => label)).toEqual([
            'Instance (export)',
            'Instance link',
            'Source resource',
            'Source resource link',
            'Export date',
        ]);
        expect(result.similarity?.label).toBe('Similarity (export)');
    });

    it('links a uid: resource with its encoded id', async () => {
        const result = await buildResourcesExport(
            makeCtx(),
            { uris: ['uid:/a'], resourceUri: 'uid:/a b', labels },
            host,
            now,
        );
        expect(result.columns[3].value).toBe(
            'https://lodex.fr/instance/demo/uid:/a%20b',
        );
    });

    it('links a URL resource through /resource?uri=', async () => {
        const result = await buildResourcesExport(
            makeCtx(),
            {
                uris: ['uid:/a'],
                resourceUri: 'https://data.fr/r/1',
                labels,
            },
            host,
            now,
        );
        expect(result.columns[3].value).toBe(
            'https://lodex.fr/instance/demo/resource?uri=https%3A%2F%2Fdata.fr%2Fr%2F1',
        );
    });

    it('links a found resource even with an empty title', async () => {
        const ctx = makeCtx();
        ctx.publishedDataset.findByUri = jest.fn(async () => ({
            uri: 'uid:/cur',
            versions: [{ title: '' }],
        }));
        const result = await buildResourcesExport(
            ctx,
            { uris: ['uid:/a'], resourceUri: 'uid:/cur', labels },
            host,
            now,
        );
        expect(result.columns[2].value).toBe('');
        expect(result.columns[3].value).toBe(
            'https://lodex.fr/instance/demo/uid:/cur',
        );
    });

    it('falls back to the tenant name without a dataset title', async () => {
        const ctx = makeCtx();
        ctx.field.findOne = jest.fn(async () => null);
        const result = await buildResourcesExport(
            ctx,
            { uris: ['uid:/a'], labels },
            host,
            now,
        );
        expect(result.columns[0].value).toBe('demo');
    });
});

describe('exportResourcesSchema', () => {
    it('rejects an empty uri list and more than 1000 uris', () => {
        expect(
            exportResourcesSchema.safeParse({ uris: [], labels }).success,
        ).toBe(false);
        expect(
            exportResourcesSchema.safeParse({
                uris: Array.from({ length: 1001 }, (_, i) => `uid:/${i}`),
                labels,
            }).success,
        ).toBe(false);
        expect(
            exportResourcesSchema.safeParse({ uris: ['uid:/a'], labels })
                .success,
        ).toBe(true);
    });
});
