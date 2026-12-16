import config from 'config';
import http from 'http';
import Koa from 'koa';
import mount from 'koa-mount';

import auth from './auth';
import authMiddleware from '../services/authMiddleware';

jest.mock('../services/logger.ts', () => ({
    __esModule: true,
    default: () => ({ info: jest.fn(), error: jest.fn() }),
}));

const request = (
    app: Koa,
    path: string,
    { method = 'GET', headers = {} } = {},
) =>
    new Promise<http.IncomingMessage>((resolve, reject) => {
        const server = app.listen(0, () => {
            const { port } = server.address() as { port: number };
            http.request({ port, path, method, headers }, (response) => {
                response.resume();
                response.on('end', () => server.close(() => resolve(response)));
            })
                .on('error', reject)
                .end();
        });
    });

describe('auth routes', () => {
    const app = new Koa();
    app.use(mount('/auth', auth));

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should redirect the login to authFede', async () => {
        const response = await request(app, '/auth/login');

        expect(response.statusCode).toBe(302);
        expect(response.headers.location).toContain(
            'https://api.istex.fr/authFede/?target=',
        );
    });

    it('should set the session cookie when authFede confirms it', async () => {
        const fetchSpy = jest
            .spyOn(global, 'fetch')
            .mockResolvedValue(Response.json({ _id: 'jane' }));

        const response = await request(
            app,
            '/auth/callback?cookie=_shibsession_valid%3Dabc&returnTo=%2Finstances%2Fstart%2F',
        );

        expect(response.statusCode).toBe(302);
        expect(response.headers.location).toBe('/instances/start/');
        expect(response.headers['set-cookie']?.[0]).toMatch(
            /^_shibsession_valid=abc;.*secure; httponly/,
        );
        // the callback URL carries the cookie: never forward it as a referer
        expect(response.headers['referrer-policy']).toBe('no-referrer');
        // the cookie was sent to authFede for verification
        expect(fetchSpy).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                headers: expect.objectContaining({
                    Cookie: '_shibsession_valid=abc',
                }),
            }),
        );
    });

    it('should refuse a cookie that authFede does not confirm', async () => {
        jest.spyOn(global, 'fetch').mockResolvedValue(
            new Response('no', { status: 401 }),
        );

        const response = await request(
            app,
            '/auth/callback?cookie=_shibsession_evil%3Dx',
        );

        expect(response.statusCode).toBe(401);
        expect(response.headers['set-cookie']).toBeUndefined();
    });

    it('should answer 503 when authFede is unreachable', async () => {
        jest.spyOn(global, 'fetch').mockRejectedValue(
            new Error('network down'),
        );

        const response = await request(
            app,
            '/auth/callback?cookie=_shibsession_down%3Dx',
        );

        expect(response.statusCode).toBe(503);
        expect(response.headers['set-cookie']).toBeUndefined();
    });

    it('should refuse a cookie larger than the maximum size without calling authFede', async () => {
        const fetchSpy = jest.spyOn(global, 'fetch');

        const response = await request(
            app,
            `/auth/callback?cookie=_shibsession_big%3D${'a'.repeat(5000)}`,
        );

        expect(response.statusCode).toBe(413);
        expect(response.headers['set-cookie']).toBeUndefined();
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('should refuse a cookie with an invalid name without calling authFede', async () => {
        const fetchSpy = jest.spyOn(global, 'fetch');

        const response = await request(
            app,
            '/auth/callback?cookie=_shibsession_bad%20name%3Dx',
        );

        expect(response.statusCode).toBe(400);
        expect(response.headers['set-cookie']).toBeUndefined();
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('should refuse any other cookie', async () => {
        const fetchSpy = jest.spyOn(global, 'fetch');

        const response = await request(
            app,
            '/auth/callback?cookie=lodex_token_default%3Dxyz',
        );

        expect(response.statusCode).toBe(400);
        expect(response.headers['set-cookie']).toBeUndefined();
        expect(fetchSpy).not.toHaveBeenCalled();
    });
});

describe('authMiddleware', () => {
    const app = new Koa();
    app.use(authMiddleware);
    app.use((ctx) => {
        ctx.body = ctx.state.user;
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should let every request pass when disabled', async () => {
        const get = config.get.bind(config);
        jest.spyOn(config, 'get').mockImplementation(((key: string) =>
            key === 'forwardAuth.enabled' ? false : get(key)) as any);
        const fetchSpy = jest.spyOn(global, 'fetch');

        const response = await request(app, '/', { method: 'POST' });

        expect(response.statusCode).toBe(204);
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('should only send the session cookie to authFede', async () => {
        const fetchSpy = jest
            .spyOn(global, 'fetch')
            .mockResolvedValue(Response.json({ _id: 'jane' }));

        const response = await request(app, '/', {
            headers: { cookie: 'lodex_token=secret; _shibsession_abc=xyz' },
        });

        expect(response.statusCode).toBe(200);
        expect(fetchSpy.mock.calls[0]![1]?.headers).toMatchObject({
            Cookie: '_shibsession_abc=xyz',
        });
    });

    it('should redirect a visitor without session to the login', async () => {
        const response = await request(app, '/page', {
            headers: { accept: 'text/html' },
        });

        expect(response.headers.location).toBe('/auth/login?returnTo=%2Fpage');
    });

    it('should answer 401 to a POST without session', async () => {
        const response = await request(app, '/', { method: 'POST' });

        expect(response.statusCode).toBe(401);
    });
});
