// @ts-expect-error TS(2792): Cannot find module '@ezs/core'. Did you mean to se... Remove this comment to see the full error message
import ezs from '@ezs/core';
import progress from './progress';
import getLogger from './logger';

async function insert(this: any, data: any, feed: any) {
    const method = this.getParam('method');
    const ctx = this.getEnv();
    if (!this.nb) {
        this.nb = 0;
    }
    if (this.isLast()) {
        return feed.close();
    }
    try {
        this.nb += data.length;
        const result = await ctx.dataset[method](data);
        progress.incrementProgress(ctx.tenant, data.length);
        return feed.send(result);
    } catch (error) {
        return feed.send(error);
    }
}

export default async (stream: any, ctx: any) => {
    const datasetSize = await ctx.dataset.count();
    const method = datasetSize === 0 ? 'insertBatch' : 'bulkUpsertByUri';
    return new Promise((resolve: any, reject: any) => {
        let insertedTotal = 0;
        const fail = (e: any) => {
            const logger = getLogger(ctx.tenant);
            logger.error('Error in the import stream pipeline', e);
            reject(e.sourceError || e);
        };
        // .pipe does not pass on an error of the stream (a cursor killed by
        // MongoDB, see importFiles): the save would never end
        stream
            .on('error', fail)
            .pipe(ezs('group', { length: 100 }))
            .pipe(ezs(insert, { method }, ctx))
            .pipe(ezs.catch())
            .on('error', fail)
            .on('data', ({ insertedCount = 0 }) => {
                insertedTotal += insertedCount;
            })
            .on('end', () => {
                resolve(insertedTotal);
            });
    });
};
