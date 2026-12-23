import { getSlugError, type Page } from '@lodex/common';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';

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

const app = new Koa();

app.use(route.get('/', getPages));
app.use(koaBodyParser());
app.use(route.post('/', postPage));
app.use(route.put('/:id', putPage));
app.use(route.delete('/:id', deletePage));

export default app;
