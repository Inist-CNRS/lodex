type BuildVectorSearchPipelineParams = {
    queryVector: number[];
    filter: object;
    filterDocuments: object;
    limit: number;
    // threshold on the raw vectorSearchScore, used without minSimilarity
    minScore: number;
    // threshold on the similarity rounded to 2 decimals, the displayed value
    minSimilarity?: number;
    // add the rounded similarity to each result
    withSimilarity?: boolean;
};

// limit is capped at 10000 by $vectorSearch
const MAX_VECTOR_SEARCH_LIMIT = 10000;

// The similarity (cosine: 2 × score − 1, at least 0) rounded to 2 decimals,
// as the page displays it: floor(200 × score − 99.5) / 100. Half up like
// Intl.NumberFormat, not $round (half to even); 1e-9 absorbs floating-point
// error (0.635 computed as 0.63499…).
const ROUNDED_SIMILARITY = {
    $max: [
        0,
        {
            $divide: [
                {
                    $floor: {
                        $add: [{ $multiply: ['$value', 200] }, -99.5, 1e-9],
                    },
                },
                100,
            ],
        },
    ],
};

export const buildVectorSearchPipeline = ({
    queryVector,
    filter,
    filterDocuments,
    limit,
    minScore,
    minSimilarity,
    withSimilarity = false,
}: BuildVectorSearchPipelineParams): object[] => {
    // The embedding web service answers an empty text with no vector, and
    // embedding-api leaves out a text it failed to embed (expand then sets an
    // error): say so, rather than Mongo's "indexed with N dimensions but
    // queried with 0"
    if (!Array.isArray(queryVector) || queryVector.length === 0) {
        const cause =
            (queryVector as unknown) instanceof Error
                ? ` (${(queryVector as unknown as Error).message})`
                : '';
        throw new Error(
            `No query vector: the embedding web service returned no vector${cause}`,
        );
    }
    const hasDocumentFilter = Object.keys(filterDocuments).length > 0;
    const clampedLimit = Math.min(MAX_VECTOR_SEARCH_LIMIT, limit);
    // No threshold applies without a document filter: this keeps the
    // behaviour vsearch/vanswer had before minSimilarity was added.
    // minSimilarity compares the displayed (rounded) similarity (#4095).
    const hasSimilarityThreshold =
        hasDocumentFilter && minSimilarity !== undefined;
    const threshold = hasSimilarityThreshold
        ? { similarity: { $gte: minSimilarity } }
        : { value: { $gte: minScore } };

    return [
        {
            $vectorSearch: {
                index: 'vector_index',
                path: 'value',
                filter,
                queryVector,
                // Exact search: scored on the full-fidelity vectors kept next to
                // the scalar index. The approximate search scored the compressed
                // vectors, off by up to 0.005 and differently on each instance (#4095).
                exact: true,
                limit: clampedLimit,
            },
        },
        {
            $project: {
                _id: 0,
                id: 1,
                value: { $meta: 'vectorSearchScore' },
            },
        },
        ...(withSimilarity || hasSimilarityThreshold
            ? [{ $addFields: { similarity: ROUNDED_SIMILARITY } }]
            : []),
        ...(hasDocumentFilter ? [{ $match: threshold }] : []),
        // Sorted before the $lookup, while rows are still small.
        { $sort: { value: -1 } },
        {
            $lookup: {
                from: 'publishedDataset',
                localField: 'id',
                foreignField: 'uri',
                as: 'documents',
            },
        },
        {
            $match: hasDocumentFilter
                ? { documents: { $elemMatch: filterDocuments } }
                : {},
        },
    ];
};
