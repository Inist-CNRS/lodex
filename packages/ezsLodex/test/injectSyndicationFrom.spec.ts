// @ts-expect-error TS7016
import ezs from '@ezs/core';
// @ts-expect-error TS7016
import from from 'from';
import { MongoClient } from 'mongodb';
import ezsLodex from '../src';
import { handles } from '../src/mongoDatabase';

ezs.use(ezsLodex);

describe('injectSyndicationFrom', () => {
    const connectionStringURI = process.env.MONGODB_URI_FOR_TESTS as string;
    let connection: any;
    let db: any;

    beforeAll(async () => {
        connection = await MongoClient.connect(connectionStringURI);
        db = connection.db();
    });

    afterAll(async () => {
        await Promise.all(
            Object.keys(handles).map((key) =>
                (handles as Record<string, any>)[key].close(),
            ),
        );
        await connection.close();
    });

    beforeEach(async () => {
        await db.collection('field').insertMany([
            { name: 'tit', overview: 1, position: 1 },
            { name: 'sum', overview: 2, position: 2 },
            { name: 'oth', position: 3 },
        ]);
        await db.collection('publishedDataset').insertMany([
            { uri: 'uid:/a', versions: [{ tit: 'T', sum: 'S', oth: 'O' }] },
            {
                uri: 'uid:/b',
                versions: [{ tit: 'old title' }, { tit: 'new title' }],
            },
        ]);
    });

    afterEach(async () => db.dropDatabase());

    const run = (params: Record<string, unknown> = {}, uri = 'uid:/a') =>
        new Promise<any[]>((resolve, reject) => {
            const res: any[] = [];
            from([{ value: uri }])
                .pipe(
                    ezs('injectSyndicationFrom', {
                        connectionStringURI,
                        ...params,
                    }),
                )
                .on('data', (data: any) => res.push(data))
                .on('end', () => resolve(res))
                .on('error', reject);
        });

    it('uses the syndication fields by default', async () => {
        const [result] = await run();
        expect(result.value_title).toBe('T');
        expect(result.value_summary).toBe('S');
    });

    it('uses the given field names', async () => {
        const [result] = await run({ titleField: 'oth' });
        expect(result.value_title).toBe('O');
        expect(result.value_summary).toBe('S');
    });

    it('returns nothing for an empty field name', async () => {
        const [result] = await run({ summaryField: '' });
        expect(result.value_summary).toBeUndefined();
        expect(result.value_title).toBe('T');
    });

    // Same params as vsearch-precomputed.ini: read from the environment,
    // where a field not sent to the routine is undefined.
    const runScript = (environment: Record<string, unknown>) =>
        new Promise<any[]>((resolve, reject) => {
            const res: any[] = [];
            const script = `
[injectSyndicationFrom]
connectionStringURI = env('connectionStringURI')
path = value
titleField = env('titleField')
summaryField = env('summaryField')
detail1Field = env('detail1Field')
detail2Field = env('detail2Field')
subtitleField = env('subtitleField')
`;
            from([{ value: 'uid:/a' }])
                .pipe(
                    ezs(
                        'delegate',
                        { script },
                        { connectionStringURI, ...environment },
                    ),
                )
                .on('data', (data: any) => res.push(data))
                .on('end', () => resolve(res))
                .on('error', reject);
        });

    it('falls back on the syndication fields when the routine gets no field', async () => {
        const [result] = await runScript({});
        expect(result.value_title).toBe('T');
        expect(result.value_summary).toBe('S');
    });

    it('reads the fields sent to the routine, empty for none', async () => {
        const [result] = await runScript({
            titleField: 'oth',
            summaryField: '',
        });
        expect(result.value_title).toBe('O');
        expect(result.value_summary).toBeUndefined();
    });

    it('uses the last version of a resource, as the other routines do', async () => {
        const [result] = await run({}, 'uid:/b');
        expect(result.value_title).toBe('new title');
    });

    it('injects nothing for a resource that is not published', async () => {
        const [result] = await run({}, 'uid:/unknown');
        expect(result.value).toBe('uid:/unknown');
        expect(result.value_title).toBeUndefined();
    });
});
