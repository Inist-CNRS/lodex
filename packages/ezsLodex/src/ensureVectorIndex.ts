import { setTimeout as sleep } from 'node:timers/promises';
import type { Document, SearchIndexDescription } from 'mongodb';

type VectorIndex = SearchIndexDescription & {
    name: string;
    definition: {
        fields: ({ path: string; numDimensions: number } & Document)[];
    };
};

// The vector index of a precomputed collection, searched by
// buildVectorSearchPipeline. Created by the precomputed when it saves vectors,
// else by the first search
// https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-type/
export const vectorIndex = (numDimensions: number): VectorIndex => ({
    name: 'vector_index',
    type: 'vectorSearch',
    definition: {
        fields: [
            {
                type: 'vector',
                numDimensions,
                path: 'value',
                similarity: 'cosine',
                quantization: 'scalar',
            },
        ],
    },
});

type Cursor = { toArray(): Promise<Document[]> };

// only what is used: the API passes a collection of its own mongodb package
type SearchIndexCollection = {
    listSearchIndexes(name: string): Cursor;
    createSearchIndex(index: VectorIndex): Promise<unknown>;
    estimatedDocumentCount(): Promise<number>;
    aggregate(pipeline: Document[]): Cursor;
};

/**
 * Creates the vector index if missing, then waits until a search finds
 * documents. mongot builds an index in the background: a search on an index
 * still building finds nothing, so the first question of a new site had no
 * document (#4141). The index status is not waited for: mongot community
 * reports it late, long after the index can be searched.
 */
export const ensureVectorIndex = async (
    collection: SearchIndexCollection,
    index: VectorIndex,
    // past this delay the search runs anyway (finds nothing, as before).
    // Fits the 15 s margin of the ai-search routine
    { timeoutMs = 10000, intervalMs = 500 } = {},
) => {
    const find = async (): Promise<Document | undefined> =>
        (await collection.listSearchIndexes(index.name).toArray())[0];

    const existing = await find();
    if (existing?.queryable) {
        return;
    }
    if (!existing) {
        try {
            await collection.createSearchIndex(index);
        } catch (error) {
            // created meanwhile by a concurrent search
            if (!(await find())) {
                throw error;
            }
        }
    }
    // a search in an empty collection never finds anything
    if ((await collection.estimatedDocumentCount()) === 0) {
        return;
    }
    const [{ path, numDimensions }] = index.definition.fields;
    const findsDocuments = () =>
        collection
            .aggregate([
                {
                    $vectorSearch: {
                        index: index.name,
                        path,
                        queryVector: Array(numDimensions).fill(1),
                        exact: true,
                        limit: 1,
                    },
                },
            ])
            .toArray()
            // an index not started yet refuses the search
            .then(
                (documents) => documents.length > 0,
                () => false,
            );
    const deadline = Date.now() + timeoutMs;
    while (!(await findsDocuments()) && Date.now() < deadline) {
        await sleep(intervalMs);
    }
};
