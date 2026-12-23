import menu from './menu';

const createCtx = (visiblePages: unknown[]): any => ({
    configTenant: {
        leftMenu: [],
        rightMenu: [],
        advancedMenu: [],
        customRoutes: ['/animaux-marins', '/about.html'],
    },
    page: { findVisible: async () => visiblePages },
});

describe('menu', () => {
    it('should give the visible pages, and leave them out of the custom routes', async () => {
        const ctx = createCtx([
            {
                _id: 'p1',
                name: 'Animaux',
                slug: 'animaux-marins',
                visible: true,
                layout: 'summary',
                searchAndFacets: true,
            },
        ]);
        await menu(ctx);
        expect(ctx.body.pages).toEqual([
            {
                _id: 'p1',
                name: 'Animaux',
                slug: 'animaux-marins',
                layout: 'summary',
                searchAndFacets: true,
            },
        ]);
        expect(ctx.body.customRoutes).toEqual(['/about.html']);
    });

    it('should keep the custom route when no visible page has its link', async () => {
        const ctx = createCtx([]);
        await menu(ctx);
        expect(ctx.body.pages).toEqual([]);
        expect(ctx.body.customRoutes).toEqual([
            '/animaux-marins',
            '/about.html',
        ]);
    });
});
