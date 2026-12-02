import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'. Did you mean to se... Remove this comment to see the full error message
import ezs from '@ezs/core';
import { PassThrough } from 'stream';
import config from 'config';
import {
    doNotKeep,
    revalidateUntilDataChanges,
} from '../../services/dataVersion';

import Script from '../../services/script';
import { buildResourcesExport, exportResourcesSchema } from './exportResources';
import { cleanHost } from '@lodex/common';
import { mongoConnectionString } from '../../services/mongoClient';
import { ObjectId } from 'mongodb';
import getLogger from '../../services/logger';
import {
    closeIfHeadersSent,
    withEmptyFallback,
} from '../../services/streamHelper';

const baseURL: string = config.has('baseURL')
    ? config.get('baseURL')
    : `http://localhost:${config.get('port')}`;
const host = cleanHost(baseURL);
const exportersScripts = new Script('exporters');
const formatExportersScripts = new Script('formatExporters');

export function getFacetsWithoutId(facets: any) {
    if (!facets) {
        return {};
    }
    return Object.keys(facets).reduce((acc: any, facetName: any) => {
        if (Array.isArray(facets[facetName])) {
            acc[facetName] = facets[facetName].map(
                (facetValue: any) => facetValue.value,
            );
        } else {
            acc[facetName] = facets[facetName];
        }
        return acc;
    }, {});
}

const parseFieldsParams = (fieldsParams: any) =>
    typeof fieldsParams === 'string' && fieldsParams !== ''
        ? fieldsParams.split('/').filter((x: any) => x)
        : '';

const streamExporter = (
    ctx: any,
    exporterName: string,
    query: any,
    metaData: any,
    isFormatExporters = false,
) => {
    const workersUrlPrefix = `${config.get('ezs.url')}/${isFormatExporters ? 'formatExporters' : 'exporters'}`;
    ctx.type = metaData.mimeType;
    ctx.status = 200;
    if (metaData.fileName) {
        const attachmentOpts = {
            fallback: false,
            type: metaData.type === 'file' ? 'attachment' : 'inline',
        };
        ctx.attachment(metaData.fileName, attachmentOpts);
    }

    const environment = {
        timeout: config.get('timeout'),
    };
    const logger = getLogger(ctx.tenant);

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
        ctx.status = 204;
        doNotKeep(ctx);
        // ctx.body.write('{"total":0}');  JSON is not the only export format
        logger.error('Empty response with ', ctx.path, ' and', ctx.query);
    };
    const workers_url = `${workersUrlPrefix}/${exporterName}`;
    logger.debug(`Connecting to ${workers_url} with ${JSON.stringify(query)}`);
    const script = `
    [use]
    plugin = basics

    ; decode dat from the parent process
    [unpack]

    ; connect to the ezs server
    [URLConnect]
    url = ${workers_url}
    timeout = ${config.get('workersStreamTimeout')}
    streaming = ${config.get('streaming')},
    json = false
    encoder = pack

    `;
    ctx.body = input
        .pipe(ezs('pack')) // encode to transfert to the thread
        .pipe(
            ezs(
                config.get('ezs.mainStatement.export'),
                {
                    script,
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
};

const middlewareScript = (isFormatExporters = false) => {
    const scripts = isFormatExporters
        ? formatExportersScripts
        : exportersScripts;

    return async (ctx: any, scriptNameCalledParam: any, fieldsParams: any) => {
        const currentScript = await scripts.get(scriptNameCalledParam);
        if (!currentScript) {
            ctx.throw(404, `Unknown script '${scriptNameCalledParam}'.ini`);
        }

        const [, metaData, exporterName] = currentScript;
        const {
            uri,
            sortDir,
            sortBy,
            match,
            invertedFacets,
            ...facetsWithValueIds
        } = ctx.query;
        // Legacy
        const orderBy = [
            sortBy || '_id',
            String(sortDir || 'asc').toLowerCase(),
        ].join('/');

        const facets = {};
        for (const [facetName, facetValueIds = []] of Object.entries(
            facetsWithValueIds,
        )) {
            if (Array.isArray(facetValueIds)) {
                const facetValues = await Promise.all(
                    facetValueIds.map(async (facetValueId: any) => {
                        const facetValue = await ctx.publishedFacet.findOne({
                            _id: new ObjectId(facetValueId),
                        });
                        return facetValue.value;
                    }),
                );
                // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
                facets[facetName] = facetValues;
            }
        }

        const query = {
            orderBy,
            field: parseFieldsParams(fieldsParams),
            invertedFacets,
            match: match,
            ...facets,
            connectionStringURI: mongoConnectionString(ctx.tenant),
            host,
            uri,
        };

        streamExporter(ctx, exporterName, query, metaData, isFormatExporters);
    };
};

const parseBody = koaBodyParser({
    jsonLimit: '500kb',
    enableTypes: ['json'],
    onerror: () => {},
});

export const exportResources = async (ctx: any, exporterNameCalled: string) => {
    await parseBody(ctx, async () => {});
    const parsed = exportResourcesSchema.safeParse(ctx.request.body);
    if (!parsed.success) {
        return ctx.throw(400, parsed.error.message);
    }
    const currentScript = await exportersScripts.get(exporterNameCalled);
    if (!currentScript) {
        ctx.throw(404, `Unknown script '${exporterNameCalled}'.ini`);
    }
    const [, metaData, exporterName] = currentScript;
    const resourcesExport = await buildResourcesExport(ctx, parsed.data, host);
    const query = {
        orderBy: '_id/asc',
        connectionStringURI: mongoConnectionString(ctx.tenant),
        host,
        resourcesExport,
    };
    streamExporter(ctx, exporterName, query, metaData);
};

export async function getScripts(ctx: any) {
    ctx.body = await exportersScripts.list();
}

const app = new Koa();
app.use(revalidateUntilDataChanges);

app.use(async (ctx: any, next: any) => {
    ctx.response.set('Vary', 'X-Lodex-Tenant');
    await next();
});

app.use(route.get('/', getScripts));
app.use(route.post('/resources/:exporter', exportResources));
app.use(route.get('/format/:scriptNameCalled', middlewareScript(true)));
app.use(route.get('/format/:scriptNameCalled/(.*)', middlewareScript(true)));
app.use(route.get('/:scriptNameCalled', middlewareScript()));
app.use(route.get('/:scriptNameCalled/(.*)', middlewareScript()));

export default app;
