import http from 'http';

import controller from './index';
//
//
//WARNING: The tests require that the value of `forwardAuth.enable` be “true”
//
//
jest.mock('../services/repositoryMiddleware', () => ({
    __esModule: true,
    default: async (ctx: any, next: any) => {
        ctx.configTenantCollection = { findLast: async () => null };
        await next();
    },
    mongoRootAdminClient: async (_ctx: any, next: any) => next(),
}));
jest.mock('./api', () => new (jest.requireActual('koa'))());
jest.mock('./embedded', () => new (jest.requireActual('koa'))());
jest.mock('./webhook', () => new (jest.requireActual('koa'))());
jest.mock('./rootAdmin', () => new (jest.requireActual('koa'))());
jest.mock('./customPage', () => jest.fn());
jest.mock('./front', () => {
    const app = new (jest.requireActual('koa'))();
    app.use((ctx: any) => {
        ctx.body = 'page';
    });
    return app;
});

const request = (path: string, method = 'GET') =>
    new Promise<http.IncomingMessage>((resolve, reject) => {
        const server = controller.listen(0, () => {
            const { port } = server.address() as { port: number };
            const headers = { accept: 'text/html' };
            http.request({ port, path, method, headers }, (response) => {
                response.resume();
                response.on('end', () => server.close(() => resolve(response)));
            })
                .on('error', reject)
                .end();
        });
    });

describe('start instance protection', () => {
    it.each(['/instances/start', '/instances/start/', '/instances/Start?a=1'])(
        'should redirect a visitor without session from %s to the login',
        async (path) => {
            const response = await request(path);

            expect(response.statusCode).toBe(302);
            expect(response.headers.location).toBe(
                `/auth/login?returnTo=${encodeURIComponent(path)}`,
            );
        },
    );

    it('should refuse a creation without session', async () => {
        const response = await request('/startInstance', 'POST');

        // 404 while the feature is disabled, which is the default
        expect([401, 404]).toContain(response.statusCode);
    });

    it('should leave the other administration pages to their own login', async () => {
        const response = await request('/instances/login');

        expect(response.statusCode).toBe(200);
    });
});
