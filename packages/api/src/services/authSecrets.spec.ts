import koaJwt from 'koa-jwt';
import jwt from 'jsonwebtoken';
import mongoClient from './mongoClient';
import {
    cookieSecret,
    getAuthSecrets,
    isFromAnotherTenant,
} from './authSecrets';

describe('authSecrets', () => {
    it('draws long random secrets, keeps them in the admin database and reuses them', async () => {
        const secrets = await getAuthSecrets();

        expect(secrets.cookieSecret).toMatch(/^[0-9a-f]{128}$/);
        expect(secrets.headerSecret).toMatch(/^[0-9a-f]{128}$/);
        expect(secrets.cookieSecret).not.toBe(secrets.headerSecret);

        const db = await mongoClient('admin');
        expect(
            await db.collection('authSecrets').findOne({ _id: 'jwt' as any }),
        ).toMatchObject(secrets);
        expect(await getAuthSecrets()).toEqual(secrets);
    });

    it('rejects a token signed with the former hardcoded secret', async () => {
        const forged = jwt.sign({ role: 'root' }, 'cookie');
        const secret = await cookieSecret();
        expect(() => jwt.verify(forged, secret)).toThrow('invalid signature');
    });

    describe('isFromAnotherTenant', () => {
        const run = async (tenant: string, token: string) => {
            const ctx: any = {
                tenant,
                state: {},
                cookies: { get: () => token },
                header: {},
            };
            await koaJwt({
                secret: cookieSecret,
                cookie: 'lodex_token',
                key: 'cookie',
                passthrough: true,
                isRevoked: isFromAnotherTenant,
            } as any)(ctx, async () => {});
            return ctx.state.cookie;
        };

        it('accepts a token on the instance that issued it', async () => {
            const { cookieSecret: secret } = await getAuthSecrets();
            const token = jwt.sign({ role: 'admin', tenant: 'a' }, secret);
            expect(await run('a', token)).toMatchObject({ tenant: 'a' });
        });

        it('ignores a token issued by another instance, or with no instance', async () => {
            const { cookieSecret: secret } = await getAuthSecrets();
            expect(
                await run(
                    'b',
                    jwt.sign({ role: 'admin', tenant: 'a' }, secret),
                ),
            ).toBeUndefined();
            expect(
                await run('b', jwt.sign({ role: 'admin' }, secret)),
            ).toBeUndefined();
        });
    });
});
