import Koa from 'koa';
import mount from 'koa-mount';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'.
import ezs from '@ezs/core';
import exportApp, { getFacetsWithoutId } from './export';

// The worker is never reached: ezs (the pipeline to the workers) is a mock.
jest.mock('@ezs/core', () => {
    const mockEzs: any = jest.fn(() => {
        throw new Error('the worker must not be called');
    });
    mockEzs.metaFile = jest.fn(() => ({
        label: 'export',
        type: 'file',
        mimeType: 'text/csv',
    }));
    mockEzs.catch = jest.fn();
    mockEzs.toBuffer = jest.fn();
    return { __esModule: true, default: mockEzs };
});

describe('Export getFacetsWithoutId', function () {
    it('Should return an object without ID', function () {
        const facets = {
            facet1: [
                {
                    value: 'val1',
                    count: 1,
                    id: 'id1',
                },
                {
                    value: 'val2',
                    count: 2,
                    id: 'id2',
                },
            ],
            facet2: [
                {
                    value: 'val3',
                    count: 3,
                    id: 'id3',
                },
                {
                    value: 'val4',
                    count: 4,
                    id: 'id4',
                },
            ],
        };
        const facetsWithoutId = {
            facet1: ['val1', 'val2'],
            facet2: ['val3', 'val4'],
        };

        expect(getFacetsWithoutId(facets)).toEqual(facetsWithoutId);
    });

    it('Should return an empty object', function () {
        // @ts-expect-error TS(2304): Cannot find name 'expect'.
        expect(getFacetsWithoutId()).toEqual({});
    });
});

describe('POST /export/resources/:exporter', () => {
    let server: Server;
    let url: string;
    const labels = {
        instance: 'Instance',
        instanceLink: 'Instance link',
        resource: 'Source resource',
        resourceLink: 'Source resource link',
        exportDate: 'Export date',
        similarity: 'Similarity',
    };

    beforeAll(async () => {
        const app = new Koa();
        app.use(async (ctx: any, next) => {
            ctx.tenant = 'default';
            await next();
        });
        app.use(mount('/export', exportApp));
        server = app.listen(0);
        await new Promise((resolve) => server.once('listening', resolve));
        url = `http://localhost:${(server.address() as AddressInfo).port}/export/resources`;
    });

    afterAll(() => new Promise((resolve) => server.close(resolve)));

    beforeEach(() => {
        (ezs as jest.Mock).mockClear();
    });

    const post = (exporter: string, body: unknown) =>
        fetch(`${url}/${exporter}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

    it('answers 400 on an invalid body', async () => {
        const response = await post('csv', { uris: [], labels });
        expect(response.status).toBe(400);
        expect(ezs).not.toHaveBeenCalled();
    });

    it('answers 404 for an exporter that is not declared', async () => {
        const response = await post('raw', { uris: ['uid:/a'], labels });
        expect(response.status).toBe(404);
        expect(ezs).not.toHaveBeenCalled();
    });
});
