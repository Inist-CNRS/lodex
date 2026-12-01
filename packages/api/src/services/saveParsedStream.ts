import { SCOPE_COLLECTION, SCOPE_DOCUMENT } from '@lodex/common';

// parsedStream: the rows, or a function giving the rows of each file of a
// several files import, saved one after the other as successive imports (see
// importFiles): the rows of a file are only read when its turn comes
export const saveParsedStream = async (ctx: any, parsedStream: any) => {
    const publishedCount = await ctx.publishedDataset.count();
    const save = async () => {
        for (const stream of [parsedStream].flat()) {
            await ctx.saveStream(
                typeof stream === 'function' ? stream() : stream,
                ctx,
            );
        }
    };

    if (publishedCount === 0) {
        await save();
        await ctx.field.initializeModel();

        return ctx.dataset.count();
    }

    await save();

    // The import of a site generation does not publish: the generation
    // publishes at its end, once its enrichments are done. Its rows wait,
    // unmarked, for that publication or the next one.
    if (ctx.job?.data?.siteGenerationRunId) {
        return ctx.dataset.count();
    }

    // When dataset is already published
    // Next imports will "auto-publish" automatically: every row not
    // published yet, the ones an earlier import left waiting included.
    // publishDocuments marks them once they are published.
    const fields = await ctx.field.findAll();
    const collectionScopeFields = fields.filter((c: any) =>
        [SCOPE_COLLECTION, SCOPE_DOCUMENT].includes(c.scope),
    );

    const count = await ctx.dataset.count({
        _lodexPublished: { $ne: true },
    });

    await ctx.publishDocuments(ctx, count, collectionScopeFields);
    await ctx.publishFacets(ctx, fields, false);

    return ctx.dataset.count();
};
