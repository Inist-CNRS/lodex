import dump from './dump';
import createDatasetModel from '../../models/dataset';
import { MongoClient } from 'mongodb';
import Koa from 'koa';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { version } from '../../../../../package.json';

describe('API: Dump', () => {
    const connectionStringURI = process.env.MONGODB_URI_FOR_TESTS as string;
    let datasetModel: any;
    let connection: any;
    let server: Server;
    let url: string;
    let dataset: any;

    beforeAll(async () => {
        connection = await MongoClient.connect(connectionStringURI);
        datasetModel = await createDatasetModel(connection.db());

        const app = new Koa();
        app.use(async (ctx: any, next) => {
            ctx.dataset = dataset;
            ctx.tenant = 'instance-name';
            await next();
        });
        app.use(dump);
        await new Promise<void>((resolve) => {
            server = app.listen(0, resolve);
        });
        url = `http://localhost:${(server.address() as AddressInfo).port}`;
    });

    afterAll(async () => {
        await new Promise((resolve) => server.close(resolve));
        await connection.close();
    });

    beforeEach(async () => {
        dataset = datasetModel;
        await datasetModel.deleteMany({});
    });

    describe('with two documents', () => {
        beforeEach(async () => {
            await datasetModel.insertMany([
                { name: 'John Doe', age: 30, job: 'Software Engineer' },
                { name: 'Jane Doe', age: 25, job: 'Data Scientist' },
            ]);
        });

        it('should allow to download a dump of the dataset', async () => {
            const response = await fetch(`${url}?fields=name,age,job`);

            expect(response.status).toBe(200);
            const disposition = response.headers.get('content-disposition');
            expect(disposition).toMatch(
                `attachment; filename=instance-name_dataset_v${version}_`,
            );
            expect(disposition).toMatch(/\.jsonl$/);
            expect(await response.text()).toBe(
                '{"name":"John Doe","age":30,"job":"Software Engineer"}\n{"name":"Jane Doe","age":25,"job":"Data Scientist"}\n',
            );
        });

        it('should allow to download a dump of the dataset with specific fields', async () => {
            const response = await fetch(`${url}?fields=name`);

            expect(await response.text()).toBe(
                '{"name":"John Doe"}\n{"name":"Jane Doe"}\n',
            );
        });

        it('should dump every field when none is given', async () => {
            const response = await fetch(url);

            expect(await response.text()).toBe(
                '{"name":"John Doe","age":30,"job":"Software Engineer"}\n{"name":"Jane Doe","age":25,"job":"Data Scientist"}\n',
            );
        });
    });

    it('sends every row of a large dataset, and nothing after it', async () => {
        // Large enough to fill the socket buffers: the export used to end
        // early, with "OK", while rows were still waiting to be sent.
        const text = 'x'.repeat(100000);
        const rows = Array.from({ length: 159 }, (_, i) => ({
            uri: `uid:/${i}`,
            text,
        }));
        await datasetModel.insertMany(rows);

        const response = await fetch(url);
        const lines = (await response.text()).split('\n');

        expect(response.status).toBe(200);
        expect(lines.pop()).toBe('');
        expect(lines.map((line) => JSON.parse(line).uri)).toEqual(
            rows.map(({ uri }) => uri),
        );
    });

    it('sends an empty file for an empty dataset', async () => {
        const response = await fetch(url);

        expect(response.status).toBe(200);
        expect(await response.text()).toBe('');
    });
});
