import { configTenantInstanceMiddleware } from './index';

// the middleware is exported from the module that wires the whole app: keep the
// sub-controllers (front, api, ...) out of this test
jest.mock('./api', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./customPage', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./embedded', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./front', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./rootAdmin', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('./webhook', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../services/repositoryMiddleware', () => ({
    __esModule: true,
    default: jest.fn(),
    mongoRootAdminClient: jest.fn(),
}));

const aiSearchItem = { role: 'ai-search', position: 'right' };

const run = async (stored: any) => {
    const ctx: any = {
        configTenantCollection: {
            findLast: jest.fn().mockResolvedValue(stored),
        },
    };
    await configTenantInstanceMiddleware(ctx, jest.fn());
    return ctx;
};

describe('configTenantInstanceMiddleware', () => {
    it('removes the ai-search menu item when the AI search is disabled', async () => {
        const ctx = await run({
            front: { menu: [aiSearchItem] },
            aiSearch: { enabled: false },
        });

        expect(
            ctx.configTenant.rightMenu.filter(
                (item: any) => item.role === 'ai-search',
            ),
        ).toEqual([]);
    });

    it('keeps the ai-search menu item when the AI search is enabled on a precomputed', async () => {
        const ctx = await run({
            front: { menu: [aiSearchItem] },
            aiSearch: { enabled: true, precomputedName: 'vectors' },
        });

        expect(ctx.configTenant.rightMenu).toContainEqual(aiSearchItem);
    });

    it('removes the ai-search menu item when no precomputed is chosen', async () => {
        const ctx = await run({
            front: { menu: [aiSearchItem] },
            aiSearch: { enabled: true, precomputedName: null },
        });

        expect(
            ctx.configTenant.rightMenu.filter(
                (item: any) => item.role === 'ai-search',
            ),
        ).toEqual([]);
    });

    it('defaults aiSearch to disabled', async () => {
        const ctx = await run({ front: { menu: [] } });

        expect(ctx.configTenant.aiSearch).toEqual({
            enabled: false,
            precomputedName: null,
        });
    });
});
