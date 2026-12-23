import type { Page } from '@lodex/common';

/** The routes of the site that depend on the instance */
export const getSiteRoutes = async (ctx: any) => {
    const visiblePages: Page[] = await ctx.page.findVisible();
    const pages = visiblePages.map(
        ({ _id, name, slug, layout, searchAndFacets }) => ({
            _id,
            name,
            slug,
            layout,
            searchAndFacets,
        }),
    );
    const pageLinks = pages.map(({ slug }) => `/${slug}`);

    return {
        pages,
        // a custom entry of the menu can link to a page: the page wins
        customRoutes: ctx.configTenant.customRoutes.filter(
            (link: string) => !pageLinks.includes(link),
        ),
    };
};

export default async (ctx: any) => {
    ctx.body = {
        leftMenu: ctx.configTenant.leftMenu,
        rightMenu: ctx.configTenant.rightMenu,
        advancedMenu: ctx.configTenant.advancedMenu,
        advancedMenuButton: ctx.configTenant.advancedMenuButton,
        ...(await getSiteRoutes(ctx)),
    };
};
