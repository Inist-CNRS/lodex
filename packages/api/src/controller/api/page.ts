import { getSlugError, slugify, type Page } from '@lodex/common';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
import cloneDeep from 'lodash/cloneDeep';
import generateUid from '../../services/generateUid';

const DUPLICATE_KEY = 11000;

const fail = (ctx: any, status: number, error: string) => {
    ctx.status = status;
    ctx.body = { error };
};

// Reads the page of the request, checks it, then saves it
const savePage = async (ctx: any, save: (data: Omit<Page, '_id'>) => any) => {
    const { name, slug, visible, layout, searchAndFacets } =
        ctx.request.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
        return fail(ctx, 400, 'page_name_required');
    }
    const slugError =
        typeof slug === 'string' ? getSlugError(slug) : 'page_slug_invalid';
    if (slugError) {
        return fail(ctx, 400, slugError);
    }

    try {
        const page = await save({
            name: name.trim(),
            slug,
            visible: visible === true,
            layout: layout === 'summary' ? 'summary' : 'classic',
            searchAndFacets: searchAndFacets === true,
        });
        if (!page) {
            return fail(ctx, 404, 'page_not_found');
        }
        ctx.body = page;
    } catch (error) {
        // the unique index decides: two admins can save at the same time
        if ((error as { code?: number }).code === DUPLICATE_KEY) {
            return fail(ctx, 409, 'page_slug_already_used');
        }
        throw error;
    }
};

export const getPages = async (ctx: any) => {
    ctx.body = await ctx.page.findAll();
};

export const postPage = (ctx: any) =>
    savePage(ctx, (data) => ctx.page.create(data));

export const putPage = (ctx: any, id: string) =>
    savePage(ctx, async (data) => {
        const pages: Page[] = await ctx.page.findAll();
        const previous = pages.find(({ _id }) => _id.toString() === id);
        const page = await ctx.page.update(id, data);
        if (page && previous && previous.slug !== page.slug) {
            await ctx.annotation.moveToResource(
                `/${previous.slug}`,
                `/${page.slug}`,
            );
        }
        return page;
    });

export const deletePage = async (ctx: any, id: string) => {
    // the fields first: a failure in between leaves a page to delete again,
    // not fields that no screen shows
    await ctx.field.removeByPage(id);
    if (!(await ctx.page.delete(id))) {
        return fail(ctx, 404, 'page_not_found');
    }
    ctx.body = true;
};

// A slug free and allowed, from the name of the copy
const getFreeSlug = (name: string, pages: Page[]) => {
    const slugified = slugify(name);
    const base = slugified && !getSlugError(slugified) ? slugified : 'page';
    const used = pages.map(({ slug }) => slug);
    let slug = base;
    for (let i = 2; used.includes(slug); i++) {
        slug = `${base}-${i}`;
    }
    return slug;
};

// The copied fields get new names: their references to each other follow
const copyField = (
    field: any,
    names: Record<string, string>,
    pageId: string,
) => {
    const copy = cloneDeep(field);
    const rename = (name: string) => names[name] ?? name;
    copy.pageId = pageId;
    if (copy.completes) {
        copy.completes = rename(copy.completes);
    }
    if (Array.isArray(copy.composedOf?.fields)) {
        copy.composedOf.fields = copy.composedOf.fields.map(rename);
    }
    if (copy.format?.name === 'fieldClone' && copy.format.args?.value) {
        copy.format.args.value = rename(copy.format.args.value);
    }
    return copy;
};

// The name comes from the admin, translated. The copy is hidden until edited.
export const duplicatePage = async (ctx: any, id: string) => {
    const { name } = ctx.request.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
        return fail(ctx, 400, 'page_name_required');
    }
    const pages: Page[] = await ctx.page.findAll();
    const source = pages.find(({ _id }) => _id.toString() === id);
    if (!source) {
        return fail(ctx, 404, 'page_not_found');
    }

    let page;
    try {
        page = await ctx.page.create({
            name: name.trim(),
            slug: getFreeSlug(name, pages),
            visible: false,
            layout: source.layout ?? 'classic',
            searchAndFacets: source.searchAndFacets === true,
        });
    } catch (error) {
        // another page took the slug in between
        if ((error as { code?: number }).code === DUPLICATE_KEY) {
            return fail(ctx, 409, 'page_slug_already_used');
        }
        throw error;
    }

    // after the page: a failure in between leaves a page to delete,
    // not fields that no screen shows
    const fields = await ctx.field.find({ pageId: id }).toArray();
    const names: Record<string, string> = {};
    for (const field of fields) {
        names[field.name] = (await generateUid()) as string;
    }
    for (const field of fields) {
        await ctx.field.create(
            copyField(field, names, page._id.toString()),
            names[field.name],
            false,
        );
    }
    ctx.body = page;
};

const app = new Koa();

app.use(route.get('/', getPages));
app.use(koaBodyParser());
app.use(route.post('/', postPage));
app.use(route.put('/:id', putPage));
app.use(route.post('/:id/duplicate', duplicatePage));
app.use(route.delete('/:id', deletePage));

export default app;
