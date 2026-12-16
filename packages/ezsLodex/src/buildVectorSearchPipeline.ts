type BuildVectorSearchPipelineParams = {
    queryVector: number[];
    filter: object;
    filterDocuments: object;
    limit: number;
    minScore: number;
};

// limit is capped at 10000 by $vectorSearch
const MAX_VECTOR_SEARCH_LIMIT = 10000;

export const buildVectorSearchPipeline = ({
    queryVector,
    filter,
    filterDocuments,
    limit,
    minScore,
}: BuildVectorSearchPipelineParams): object[] => {
    const hasDocumentFilter = Object.keys(filterDocuments).length > 0;
    const clampedLimit = Math.min(MAX_VECTOR_SEARCH_LIMIT, limit);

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
        // No threshold applies without a document filter: this keeps the
        // behaviour vsearch/vanswer had before minSimilarity was added.
        ...(hasDocumentFilter
            ? [{ $match: { value: { $gte: minScore } } }]
            : []),
        // Sorted before the $lookup, while rows only carry id and score.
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
