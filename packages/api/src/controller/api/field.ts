import { invalidateRepositories } from '../../services/repositoryMiddleware';
import asyncBusboy from '@recuperateur/async-busboy';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
import moment from 'moment';
import tar from 'tar-stream';
import { randomUUID } from 'node:crypto';
import { version } from '../../../../../package.json';

import { validateField } from '../../models/field';
import indexSearchableFields from '../../services/indexSearchableFields';
import publishFacets from './publishFacets';

import {
    Overview,
    SCOPE_COLLECTION,
    SCOPE_DATASET,
    SCOPE_DOCUMENT,
    SCOPE_GRAPHIC,
} from '@lodex/common';
import { ObjectId } from 'mongodb';
import generateUid from '../../services/generateUid';
import { CONFIG_TENANT_ENTRY } from '../../services/restoreModel';
import { resetTheme, restoreFields } from '../../services/modelRestore';
import { transformField } from './field.transformer';
import { getOrCreateWorkerQueue } from '../../workers';
import { PUBLISHER } from '../../workers/publisher';
import getLogger from '../../services/logger';
import { hasResourceTitle } from '../../services/resourceTitle';

export const setup = async (ctx: any, next: any) => {
    ctx.validateField = validateField;
    ctx.publishFacets = publishFacets;
    ctx.restoreFields = restoreFields;

    try {
        await next();
    } catch (error) {
        ctx.status = 500;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { error: error.message };
    }
};

export const getAllField = async (ctx: any) => {
    ctx.body = await ctx.field.findAll();
};

export const postField = async (ctx: any) => {
    const newField = transformField(ctx.request.body);

    const { searchable } = newField;

    const result = await ctx.field.create(newField);
    if (searchable) {
        await indexSearchableFields(ctx);
    }

    if (result) {
        ctx.body = result;
        return;
    }

    ctx.status = 500;
};

export const patchField = async (ctx: any, id: any) => {
    const newField = transformField(ctx.request.body);
    // a width or label change must not rebuild the search index nor the facets
    const previousField = await ctx.field.findOneById(id);
    const hasChanged = (key: 'searchable' | 'isFacet') =>
        !previousField ||
        previousField[key] !== (newField as Record<string, unknown>)[key];

    try {
        ctx.body = await ctx.field.updateOneById(id, newField);
        if (hasChanged('searchable')) {
            await indexSearchableFields(ctx);
        }
    } catch (error) {
        ctx.status = 403;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { error: error.message };
        return;
    }

    if (hasChanged('isFacet') && (await ctx.publishedDataset.countAll()) > 0) {
        await ctx.publishFacets(ctx, [ctx.body], false);
    }
};

const SORTABLE_FIELDS = [
    Overview.RESOURCE_TITLE,
    Overview.RESOURCE_DESCRIPTION,
    Overview.RESOURCE_DETAIL_1,
    Overview.RESOURCE_DETAIL_2,
    Overview.RESOURCE_DETAIL_3,
];

export const patchOverview = async (ctx: any) => {
    const { _id, overview, subresourceId, overviewLines } = ctx.request.body;

    try {
        if (_id && !SORTABLE_FIELDS.includes(overview)) {
            await ctx.field.updateOne(
                { _id: new ObjectId(_id) },
                { $unset: { isDefaultSortField: '', sortOrder: '' } },
            );
        } else {
            await ctx.field.updateOne(
                { overview, subresourceId, _id: { $ne: new ObjectId(_id) } },
                { $unset: { isDefaultSortField: '', sortOrder: '' } },
            );
        }

        await ctx.field.updateMany(
            {
                overview,
                subresourceId,
            },
            // the lines go with the slot: the field leaving it loses them
            { $unset: { overview: '', overviewLines: '' } },
        );
        if (_id) {
            ctx.body = await ctx.field.updateOneById(_id, {
                overview,
                // the most lines the search result shows, 0: no limit
                ...(Number.isInteger(overviewLines) && overviewLines >= 0
                    ? { overviewLines }
                    : {}),
            });
        } else {
            ctx.body = { status: 'success' };
        }
    } catch (error) {
        ctx.status = 403;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { error: error.message };
        return;
    }
};

export const patchSortField = async (ctx: any) => {
    const { _id, sortOrder = 'asc' } = ctx.request.body;

    try {
        await ctx.field.updateMany(
            {},
            {
                $unset: { isDefaultSortField: '', sortOrder: '' },
            },
        );
        if (_id) {
            ctx.body = await ctx.field.updateOneById(_id, {
                isDefaultSortField: true,
                sortOrder,
            });
        } else {
            ctx.body = { status: 'success' };
        }
    } catch (error) {
        ctx.status = 400;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { status: 'error', error: error.message };
        return;
    }
};

export const patchSortOrder = async (ctx: any) => {
    const { sortOrder } = ctx.request.body;

    try {
        await ctx.field.updateOne(
            {
                isDefaultSortField: true,
            },
            {
                $set: { sortOrder },
            },
        );

        ctx.body = { status: 'success' };
    } catch (error) {
        ctx.status = 400;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { status: 'error', error: error.message };
        return;
    }
};

export const patchSearchableFields = async (ctx: any) => {
    const fields = ctx.request.body;

    try {
        const ids = fields.map((field: any) => new ObjectId(field._id));
        await ctx.field.updateMany(
            { _id: { $in: ids } },
            { $set: { searchable: true } },
        );

        await ctx.field.updateMany(
            { _id: { $nin: ids } },
            { $set: { searchable: false } },
        );

        await indexSearchableFields(ctx);
        // json: the admin reads the answer as json, a plain 'ok' fails to parse
        ctx.body = { ok: true };
    } catch (error) {
        ctx.status = 403;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = { error: error.message };
        return;
    }

    if ((await ctx.publishedDataset.countAll()) > 0) {
        await ctx.publishFacets(ctx, [ctx.body], false);
    }
};

export const removeField = async (ctx: any, id: any) => {
    ctx.body = await ctx.field.removeById(id);
    await indexSearchableFields(ctx);
};

export const exportFields = async (ctx: any) => {
    const filename = `${ctx.tenant}_model_v${version}_${moment().format('YYYY-MM-DD-HHmmss')}.tar`;
    ctx.set('Content-disposition', `attachment; filename=${filename}`);
    ctx.set('Content-type', 'application/x-tar');
    try {
        const collections = [
            'field',
            'subresource',
            'enrichment',
            'precomputed',
        ];
        const pack = tar.pack();

        for (const collection of collections) {
            let projection = {};
            if (collection === 'precomputed') {
                projection = { hasData: 0, status: 0, callId: 0, jobId: 0 };
            }

            const docs = await ctx.db
                .collection(collection)
                .find({}, { projection })
                .toArray();

            for (const doc of docs) {
                await pack.entry(
                    { name: `dataset/${collection}/${doc._id}.json` },
                    JSON.stringify(doc),
                );
            }
        }

        // Outside dataset/: restoreModel wipes every collection it restores
        const { theme, front } =
            (await ctx.configTenantCollection.findLast()) ?? {};
        await pack.entry(
            { name: CONFIG_TENANT_ENTRY },
            JSON.stringify({ theme, front }),
        );

        await pack.finalize();
        ctx.status = 200;
        ctx.body = pack;
    } catch (e) {
        ctx.status = 500;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = e.message;
    }
};

// a failure to forget the memory must not fail what already succeeded
const forgetSiteModel = async (ctx: any) => {
    try {
        await ctx.siteModel.forget();
    } catch (error) {
        getLogger(ctx.tenant).error('Unable to forget the site model', error);
    }
};

export const importFields = (asyncBusboyImpl: any) => async (ctx: any) => {
    const { files } = await asyncBusboyImpl(ctx.req);
    const fileStream = files[0];

    try {
        // the site no longer comes from a catalog model, whatever the outcome:
        // a restore failing halfway leaves a mixed model
        await forgetSiteModel(ctx);
        const { themeNotFound } =
            (await ctx.restoreFields(fileStream, ctx)) ?? {};
        const enrichments = await ctx.enrichment.findAll();
        const precomputed = await ctx.precomputed.findAll();

        ctx.body = {
            message: 'Model imported successfully',
            hasEnrichments: enrichments?.length > 0,
            hasPrecomputed: precomputed?.length > 0,
            themeNotFound,
        };
        ctx.status = 200;
    } catch (e) {
        ctx.status = 500;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        ctx.body = e.message;
    }
};

export const reorderField = async (ctx: any) => {
    const { fields } = ctx.request.body;

    const fieldsDict = await ctx.field.findByNames(fields);
    const fieldsData = fields.map((name: any) => fieldsDict[name]);

    try {
        fieldsData.reduce((prev: any, { scope }: any) => {
            if (!prev) {
                return scope;
            }

            if (prev === SCOPE_DATASET) {
                if (scope === SCOPE_DATASET) {
                    return prev;
                }

                throw new Error(
                    'Bad scope: trying to mix home fields with other fields',
                );
            }

            if (prev === SCOPE_GRAPHIC) {
                if (scope === SCOPE_GRAPHIC) {
                    return prev;
                }

                throw new Error(
                    'Bad scope: trying to mix graphic fields with other fields',
                );
            }

            if (scope === SCOPE_COLLECTION || scope === SCOPE_DOCUMENT) {
                return scope;
            }

            throw new Error(
                'Bad scope: trying to mix ressource fields with other fields',
            );
        }, null);

        ctx.body = await Promise.all(
            fields.map((name: any, position: any) =>
                ctx.field.updatePosition(
                    name,
                    name.endsWith('uri') ? 0 : position + 1,
                ),
            ),
        );
        ctx.status = 200;
    } catch (error) {
        ctx.status = 400;
        ctx.body = {
            // @ts-expect-error TS(2571): Object is of type 'unknown'.
            error: error.message,
        };
    }
};

export const duplicateField = async (ctx: any) => {
    try {
        // get field id from request body
        const { fieldId } = ctx.request.body;

        // get field from database
        const field = await ctx.field.findOneById(fieldId);

        // change name of field
        field.label = `${field.label}_copy`;
        field.name = await generateUid();
        field.position = field.position + 1;
        delete field._id;

        // save field in database
        const newField = await ctx.field.create(field);

        ctx.body = await ctx.field.updateOneById(newField._id, newField);
        await indexSearchableFields(ctx);
        if (newField.searchable) {
            await indexSearchableFields(ctx);
        }

        // a publication without resource title is refused: the field is
        // duplicated all the same
        if (await hasResourceTitle(ctx)) {
            const workerQueue = getOrCreateWorkerQueue(ctx.tenant, 1);
            await workerQueue.add(
                PUBLISHER, // Name of the job
                { jobType: PUBLISHER, tenant: ctx.tenant },
                { jobId: randomUUID() },
            );
        }
        ctx.status = 200;
        ctx.body = newField;
    } catch (error) {
        ctx.status = 400;
        ctx.body = {
            // @ts-expect-error TS(2571): Object is of type 'unknown'.
            error: error.message,
        };
        return;
    }
};

export const dropFieldCollection = async (ctx: any) => {
    try {
        // first: a failing reset must not report an error once the model is gone
        await resetTheme(ctx);
        // drop field collection except the uri field from scope collection
        await ctx.field.drop();
        await ctx.field.initializeModel();
        const collectionNames = await ctx.db.listCollections().toArray();
        if (collectionNames.map((c: any) => c.name).includes('subresource')) {
            await ctx.subresource.drop();
        }
        await forgetSiteModel(ctx);
        ctx.status = 200;
        ctx.body = { message: 'model_cleared' };
    } catch (error) {
        ctx.status = 400;
        ctx.body = {
            // @ts-expect-error TS(2571): Object is of type 'unknown'.
            error: error.message,
        };
    } finally {
        // even after a partial drop: the dropped collections need their indexes back
        invalidateRepositories(ctx.tenant);
    }
};

const app = new Koa();

app.use(setup);

app.use(route.get('/export', exportFields));
app.use(route.post('/import', importFields(asyncBusboy)));
app.use(route.delete('/', dropFieldCollection));
app.use(koaBodyParser());
app.use(route.post('/', postField));
app.use(route.post('/duplicate', duplicateField));
app.use(route.put('/reorder', reorderField));
app.use(route.patch('/searchable', patchSearchableFields));
app.use(route.patch('/overview', patchOverview));
app.use(route.patch('/sort-field', patchSortField));
app.use(route.patch('/sort-order', patchSortOrder));
app.use(route.patch('/:id', patchField));
app.use(route.del('/:id', removeField));

export const frontFieldRoutes = new Koa();

frontFieldRoutes.use(route.get('/', getAllField));

export default app;
