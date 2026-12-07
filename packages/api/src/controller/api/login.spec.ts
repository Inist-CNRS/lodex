import config from 'config';
import jwt from 'jsonwebtoken';

import { postLogin as login } from './login';
import { ADMIN_ROLE, CONTRIBUTOR_ROLE } from '@lodex/common';
import { getAuthSecrets } from '../../services/authSecrets';

const expDate = Date.now();

const auth = config.get('auth');

describe('login', () => {
    let secrets: Awaited<ReturnType<typeof getAuthSecrets>>;
    beforeAll(async () => {
        secrets = await getAuthSecrets();
    });

    // jwt.sign stamps each token with the current second (iat): the tokens
    // the tests sign again must get the same one as those of the login
    beforeEach(() => {
        jest.spyOn(Date, 'now').mockReturnValue(expDate);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('admin authentication', () => {
        it('should set ctx.status to 401, if ctx.body.username do not match with config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'not admin',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should set ctx.status to 401, if ctx.body.password do not match with config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'admin',
                        password: `not secret`,
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should return header token and set cookie with cookie token for admin when password and user name match config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'admin',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };

            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.body).toEqual({
                token: jwt.sign(
                    {
                        username: 'admin',
                        role: ADMIN_ROLE,
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.headerSecret,
                ),
                role: ADMIN_ROLE,
            });
            expect(setCookies).toHaveBeenCalledWith(
                'lodex_token_default',
                jwt.sign(
                    {
                        username: 'admin',
                        role: ADMIN_ROLE,
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.cookieSecret,
                ),
                { httpOnly: true },
            );
        });
    });

    describe('user authentication', () => {
        it('should set ctx.status to 401, if user auth is not active', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'user',
                        password: `secret`,
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });
        it('should set ctx.status to 401, if ctx.body.username do not match with userAuth config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'not user',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should set ctx.status to 401, if ctx.body.password do not match with config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'user',
                        password: `not secret`,
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should return header token and set cookie with cookie token for user when password and user name match userAuth config and userAuth is active', async () => {
            const setCookies = jest.fn();
            const ctx = {
                configTenant: {
                    userAuth: {
                        username: 'user',
                        password: 'secret',
                        active: true,
                    },
                },
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'user',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };

            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.body).toEqual({
                token: jwt.sign(
                    {
                        username: 'user',
                        role: 'user',
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.headerSecret,
                ),
                role: 'user',
            });
            expect(setCookies).toHaveBeenCalledWith(
                'lodex_token_default',
                jwt.sign(
                    {
                        username: 'user',
                        role: 'user',
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.cookieSecret,
                ),
                { httpOnly: true },
            );
        });
    });

    describe('contributor authentication', () => {
        it('should set ctx.status to 401, if contributor auth is not active', async () => {
            const setCookies = jest.fn();
            const ctx = {
                configTenant: {
                    userAuth: {
                        username: 'user',
                        password: 'secret',
                        active: true,
                    },
                    contributorAuth: {
                        username: 'contributor',
                        password: 'secret',
                        active: false,
                    },
                },
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                cookies: {
                    set: setCookies,
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'contributor',
                        password: `secret`,
                    },
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });
        it('should set ctx.status to 401, if ctx.body.username do not match with userAuth config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'not contributor',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should set ctx.status to 401, if ctx.body.password do not match with config', async () => {
            const setCookies = jest.fn();
            const ctx = {
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'contributor',
                        password: `not secret`,
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };
            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.status).toBe(401);
            expect(setCookies).not.toHaveBeenCalled();
        });

        it('should return header token and set cookie with cookie token for user when password and user name match userAuth config and userAuth is active', async () => {
            const setCookies = jest.fn();
            const ctx = {
                configTenant: {
                    userAuth: {
                        username: 'user',
                        password: 'secret',
                        active: true,
                    },
                    contributorAuth: {
                        username: 'contributor',
                        password: 'secret',
                        active: true,
                    },
                },
                tenantCollection: {
                    findOneByName: () => ({
                        username: 'admin',
                        password: 'secret',
                    }),
                },
                tenant: 'default',
                request: {
                    body: {
                        username: 'contributor',
                        password: 'secret',
                    },
                },
                cookies: {
                    set: setCookies,
                },
            };

            await login(expDate)(ctx);
            // @ts-expect-error TS(2304): Cannot find name 'expect'.
            expect(ctx.body).toEqual({
                token: jwt.sign(
                    {
                        username: 'contributor',
                        role: CONTRIBUTOR_ROLE,
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.headerSecret,
                ),
                role: CONTRIBUTOR_ROLE,
            });
            expect(setCookies).toHaveBeenCalledWith(
                'lodex_token_default',
                jwt.sign(
                    {
                        username: 'contributor',
                        role: CONTRIBUTOR_ROLE,
                        tenant: 'default',
                        // @ts-expect-error TS(18046): auth is of type unknown
                        exp: Math.ceil(expDate / 1000) + auth.expiresIn,
                    },
                    secrets.cookieSecret,
                ),
                { httpOnly: true },
            );
        });
    });
});
