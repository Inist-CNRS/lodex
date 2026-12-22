import { MongoClient } from 'mongodb';
import { buildVectorSearchPipeline } from '../src/buildVectorSearchPipeline';

describe('buildVectorSearchPipeline', () => {
    const base = {
        queryVector: [0.1, 0.2],
        filter: {},
        filterDocuments: { uri: { $ne: 'uid:/a' } },
        minScore: 0.75,
    };

    it('runs an exact search on the limit', () => {
        const [{ $vectorSearch }] = buildVectorSearchPipeline({
            ...base,
            limit: 28,
        }) as any[];
        expect($vectorSearch).toMatchObject({
            index: 'vector_index',
            path: 'value',
            limit: 28,
            exact: true,
        });
        expect($vectorSearch).not.toHaveProperty('numCandidates');
    });

    it.each([[], undefined, new Error('The value has not been processed')])(
        'refuses an empty query vector (%j)',
        (queryVector) => {
            expect(() =>
                buildVectorSearchPipeline({
                    ...base,
                    queryVector: queryVector as any,
                    limit: 10,
                }),
            ).toThrow('No query vector');
        },
    );

    it('clamps the limit to 10000', () => {
        const [{ $vectorSearch }] = buildVectorSearchPipeline({
            ...base,
            limit: 20000,
        }) as any[];
        expect($vectorSearch.limit).toBe(10000);
    });

    it.each([{ uri: { $ne: 'uid:/a' } }, {}])(
        'sorts by descending score just before the lookup (filter %j)',
        (filterDocuments) => {
            const pipeline = buildVectorSearchPipeline({
                ...base,
                filterDocuments,
                limit: 10,
            });
            const lookupIndex = pipeline.findIndex((s: any) => '$lookup' in s);
            expect(pipeline[lookupIndex - 1]).toEqual({
                $sort: { value: -1 },
            });
        },
    );

    it('keeps a resource exactly at the threshold, before the lookup', () => {
        const pipeline = buildVectorSearchPipeline({ ...base, limit: 10 });
        const lookupIndex = pipeline.findIndex((s: any) => '$lookup' in s);
        expect((pipeline[lookupIndex - 2] as any).$match).toEqual({
            value: { $gte: 0.75 },
        });
        expect((pipeline[lookupIndex + 1] as any).$match).toEqual({
            documents: { $elemMatch: { uri: { $ne: 'uid:/a' } } },
        });
    });

    it.each([{}, { minSimilarity: 0.64, withSimilarity: true }])(
        'applies no threshold without document filter (params %j)',
        (params) => {
            const pipeline = buildVectorSearchPipeline({
                ...base,
                filterDocuments: {},
                limit: 10,
                ...params,
            });
            const matches = pipeline.filter((s: any) => '$match' in s);
            expect(
                matches.every((s: any) => Object.keys(s.$match).length === 0),
            ).toBe(true);
        },
    );

    it('adds no similarity when neither asked nor filtered on', () => {
        const pipeline = buildVectorSearchPipeline({ ...base, limit: 10 });
        expect(pipeline.some((s: any) => '$addFields' in s)).toBe(false);
    });

    // Runs the stages between $project and $lookup on documents shaped like
    // the $project output ({ id, value: score }): $vectorSearch needs mongot.
    describe('rounded similarity', () => {
        const connectionStringURI = process.env.MONGODB_URI_FOR_TESTS as string;
        let connection: any;
        let collection: any;

        beforeAll(async () => {
            connection = await MongoClient.connect(connectionStringURI);
            collection = connection.db().collection('vectorSearchRounding');
        });

        afterEach(async () => {
            await collection.deleteMany({});
        });

        afterAll(async () => {
            await connection.close();
        });

        const score = (similarity: number) => (1 + similarity) / 2;

        const run = async (
            params: { minSimilarity?: number; withSimilarity?: boolean },
            scores: Record<string, number>,
        ) => {
            await collection.insertMany(
                Object.entries(scores).map(([id, value]) => ({ id, value })),
            );
            const pipeline = buildVectorSearchPipeline({
                ...base,
                limit: 10,
                ...params,
            });
            const projectIndex = pipeline.findIndex(
                (s: any) => '$project' in s,
            );
            const lookupIndex = pipeline.findIndex((s: any) => '$lookup' in s);
            return collection
                .aggregate([
                    ...pipeline.slice(projectIndex + 1, lookupIndex),
                    { $project: { _id: 0, id: 1, similarity: 1 } },
                ])
                .toArray();
        };

        it('keeps what displays as the threshold and sends the rounded value', async () => {
            const result = await run(
                { minSimilarity: 0.64, withSimilarity: true },
                {
                    a: score(0.637),
                    b: score(0.634),
                    c: score(0.635),
                    d: score(0.6472),
                },
            );
            expect(result).toEqual([
                { id: 'd', similarity: 0.65 },
                { id: 'a', similarity: 0.64 },
                { id: 'c', similarity: 0.64 },
            ]);
        });

        it('clamps a negative cosine to 0', async () => {
            const result = await run(
                { minSimilarity: 0, withSimilarity: true },
                { a: 0.3 },
            );
            expect(result).toEqual([{ id: 'a', similarity: 0 }]);
        });

        it('keeps only 1.00 for a threshold of 1', async () => {
            const result = await run(
                { minSimilarity: 1, withSimilarity: true },
                { a: 0.9975, b: 0.997 },
            );
            expect(result).toEqual([{ id: 'a', similarity: 1 }]);
        });

        it('compares a 3-decimal threshold with the rounded value', async () => {
            const result = await run(
                { minSimilarity: 0.645, withSimilarity: true },
                { a: score(0.6472), b: score(0.6431) },
            );
            expect(result).toEqual([{ id: 'a', similarity: 0.65 }]);
        });

        it('sends the rounded similarity without a threshold, filtering on the score', async () => {
            const result = await run(
                { withSimilarity: true },
                { a: 0.8, b: 0.74 },
            );
            expect(result).toEqual([{ id: 'a', similarity: 0.6 }]);
        });
    });
});
