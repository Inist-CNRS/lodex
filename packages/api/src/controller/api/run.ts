import Koa from 'koa';
import route from 'koa-route';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'. Did you mean to se... Remove this comment to see the full error message
import ezs from '@ezs/core';
import { PassThrough } from 'stream';
import config from 'config';
import {
    doNotKeep,
    revalidateUntilDataChanges,
import {
    doNotKeep,
    getDataVersion,
    revalidateUntilDataChanges,
} from '../../services/dataVersion';

import Script from '../../services/script';
import { cleanHost } from '@lodex/common';
import { mongoConnectionString } from '../../services/mongoClient';
import getLogger from '../../services/logger';
import {
    closeIfHeadersSent,
    withEmptyFallback,
} from '../../services/streamHelper';

const baseURL: string = config.has('baseURL')
    ? config.get('baseURL')
    : `http://localhost:${config.get('port')}`;

const scripts = new Script('routines');

const parseFieldsParams = (fieldsParams: any) =>
    typeof fieldsParams === 'string' && fieldsParams !== ''
        ? fieldsParams.split('/').filter((x: any) => x)
        : '';

const middlewareScript = async (
    ctx: any,
    scriptNameCalledParam: any,
    fieldsParams: any,
) => {
    const currentScript = await scripts.get(scriptNameCalledParam);
    if (!currentScript) {
        ctx.throw(404, `Unknown script '${scriptNameCalledParam}'.ini`);
    }

    const logger = getLogger(ctx.tenant);
    try {
        const [, metaData, routineName] = currentScript;
        ctx.type = metaData.mimeType;
        ctx.status = 200;
        if (metaData.fileName) {
            const attachmentOpts = {
                fallback: false,
                type: metaData.type === 'file' ? 'attachment' : 'inline',
            };
            ctx.attachment(metaData.fileName, attachmentOpts);
        }
        // Legacy
        const orderBy = [
            ctx.query.sortBy || '_id',
            String(ctx.query.sortDir || 'asc').toLowerCase(),
        ].join('/');

        const publicationDate =
            await ctx.publishedDataset.getLastPublicationDate();
        const field = parseFieldsParams(fieldsParams);
        const environment = {};
        const host = cleanHost(baseURL);
        const query = {
            orderBy,
            field,
            ...ctx.query,
            tenant: ctx.tenant,
            connectionStringURI: mongoConnectionString(ctx.tenant),
            host,
            maxTimeMS: config.get('mongo.maxTimeMS'),
            publicationDate,
        };
        const input = new PassThrough({ objectMode: true });
        const errorHandle = (err: any) => {
            ctx.status = 503;
            doNotKeep(ctx);
            ctx.body.destroy();
            closeIfHeadersSent(ctx);
            input.destroy();
            logger.error('Error with ', ctx.path, ' and', ctx.query, err);
        };
        // called only when the routine sent no data at all
        const emptyHandle = () => {
            doNotKeep(ctx);
            logger.error('Empty response with ', ctx.path, ' and', ctx.query);
            return '{"total":0}';
        };
        const workers_url = `${config.get('ezs.url')}/routines/${routineName}?${ctx.querystring}`;
        logger.debug(
            `Connecting to ${workers_url} with ${JSON.stringify(query)}`,
        );

        const script = `
        [use]
        plugin = basics

        ; connect to the ezs server
        [URLConnect]
        url = ${workers_url}
        // @ts-expect-error TS(2304): Cannot find name 'Number'.
        timeout = ${config.get('workersStreamTimeout')}
        streaming = ${config.get('streaming')}
        json = false
        encoder = pack

        `;
        ctx.body = input
            .pipe(
                ezs(
                    config.get('ezs.mainStatement.run'),
                    {
                        script,
                        encoder: 'transit',
                        decoder: 'transit',
                    },
                    environment,
                ezs(
                    config.get('ezs.mainStatement.run'),
                    {
                        script,
                        key: JSON.stringify({
                            routineName,
                            query,
                            dataVersion: getDataVersion(ctx.tenant),
                        }),
                        encoder: 'transit',
                        decoder: 'transit',
                    },
                    environment,
                ),
            )
            .pipe(ezs.catch())
            .on('error', errorHandle)
            .pipe(withEmptyFallback(emptyHandle))
            .pipe(ezs.toBuffer());
        input.write(query);
        input.end();
    } catch (err) {
        logger.error(err);
        ctx.throw(500, err);
    }
};

export async function getScripts(ctx: any) {
    ctx.body = await scripts.list();
}

const app = new Koa();
app.use(revalidateUntilDataChanges);

app.use(async (ctx: any, next: any) => {
    await next();
    ctx.response.set('Vary', 'X-Lodex-Tenant');
});

app.use(route.get('/', getScripts));
app.use(route.get('/:scriptNameCalled', middlewareScript));
app.use(route.get('/:scriptNameCalled/(.*)', middlewareScript));

export default app;
