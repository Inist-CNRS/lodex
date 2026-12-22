import http from 'http';
import jwt from 'jsonwebtoken';
import Koa from 'koa';
import mount from 'koa-mount';

import { ADMIN_ROLE } from '@lodex/common';
import api from './index';

jest.mock('../../services/authSecrets', () => ({
    ...jest.requireActual('../../services/authSecrets'),
    cookieSecret: async () => 'cookie-secret',
    headerSecret: async () => 'header-secret',
}));

const request = (app: Koa, path: string, method = 'GET', headers = {}) =>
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

describe('api access to the annotations', () => {
    // a public instance (no user login), visited by someone not logged in
    const app = new Koa();
    app.use(async (ctx: any, next) => {
        ctx.tenant = 'admin';
        ctx.configTenant = { userAuth: { active: false } };
        ctx.configTenantCollection = { findLast: async () => ({}) };
        ctx.annotation = { deleteOneById: async () => 1 };
        await next();
    });
    app.use(mount(api));

    it.each([
        ['GET', '/annotation'],
        ['GET', '/annotation/export'],
        ['GET', '/annotation/some-id'],
        ['PUT', '/annotation/some-id'],
        ['DELETE', '/annotation/some-id'],
        ['DELETE', '/annotation'],
        [
            'DELETE',
            '/annotation/batch-delete-filter?filterBy=comment&filterOperator=contains&filterValue=a',
        ],
        ['POST', '/annotation/import'],
    ])('should refuse %s %s to a visitor', async (method, path) => {
        const response = await request(app, path, method);

        expect(response.statusCode).toBe(401);
    });

    it('should let a visitor know whether they can annotate', async () => {
        const response = await request(app, '/annotation/can-annotate');

        expect(response.statusCode).toBe(200);
    });

    it('should let a visitor post an annotation', async () => {
        const response = await request(app, '/annotation', 'POST');

        // reaches the validation of the annotation, not the login
        expect(response.statusCode).toBe(400);
    });

    it('should let an admin delete an annotation', async () => {
        const token = { username: 'admin', role: ADMIN_ROLE, tenant: 'admin' };

        const response = await request(app, '/annotation/some-id', 'DELETE', {
            Cookie: `lodex_token_admin=${jwt.sign(token, 'cookie-secret')}`,
            Authorization: `Bearer ${jwt.sign(token, 'header-secret')}`,
        });

        expect(response.statusCode).toBe(200);
    });
});
