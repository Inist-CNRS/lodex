import http from 'http';
import config from 'config';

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

const requestApp = (app: any, path: string, method = 'GET') =>
    new Promise<http.IncomingMessage>((resolve, reject) => {
        const server = app.listen(0, () => {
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

const request = (path: string, method = 'GET') =>
    requestApp(controller, path, method);

describe('start instance protection', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(['/instances/start', '/instances/start/', '/instances/Start?a=1'])(
        'should redirect a visitor without session from %s to the login when the feature is enabled',
        async (path) => {
            const get = config.get.bind(config);
            jest.spyOn(config, 'get').mockImplementation(((key: string) =>
                key === 'activateStartInstance' ? true : get(key)) as any);

            const response = await request(path);

            expect(response.statusCode).toBe(302);
            expect(response.headers.location).toBe(
                `/auth/login?returnTo=${encodeURIComponent(path)}`,
            );
        },
    );

    it.each(['/instances/start', '/instances/start/'])(
        'should answer 404 directly on %s when the feature is disabled',
        async (path) => {
            // activateStartInstance is false in the test configuration
            const response = await request(path);

            expect(response.statusCode).toBe(404);
            // no detour through the Shibboleth login
            expect(response.headers.location).toBeUndefined();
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

describe('auth mounting', () => {
    afterEach(() => {
        jest.dontMock('config');
        jest.resetModules();
    });

    it('should mount /auth when forwardAuth is enabled', async () => {
        // the test configuration (NODE_ENV=test-dist) enables forwardAuth
        const response = await request('/auth/login');

        expect(response.statusCode).toBe(302);
        expect(response.headers.location).toContain('authFede');
    });

    it('should not mount /auth when forwardAuth is disabled', async () => {
        const actualConfig = jest.requireActual('config');
        jest.doMock('config', () => ({
            __esModule: true,
            default: {
                ...actualConfig,
                get: (key: string) =>
                    key === 'forwardAuth.enabled'
                        ? false
                        : actualConfig.get(key),
                has: (key: string) => actualConfig.has(key),
            },
        }));
        jest.resetModules();
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const controllerWithoutAuth = require('./index').default;

        const response = await requestApp(controllerWithoutAuth, '/auth/login');

        // no /auth route: the request falls through to the front page
        expect(response.statusCode).toBe(200);
        expect(response.headers.location).toBeUndefined();
    });
});
