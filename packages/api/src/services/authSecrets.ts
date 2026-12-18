import { randomBytes } from 'node:crypto';
import mongoClient from './mongoClient';

type AuthSecrets = { cookieSecret: string; headerSecret: string };

let secrets: Promise<AuthSecrets> | undefined;

// The JWT secrets are drawn at random the first time and kept in the admin
// database: every process of the cluster signs with the same ones, and they
// survive restarts. Never in the code or the config, where anyone could read
// them and forge a token.
const loadAuthSecrets = async (): Promise<AuthSecrets> => {
    const db = await mongoClient('admin');
    const doc = await db
        .collection<{ _id: string } & AuthSecrets>('authSecrets')
        .findOneAndUpdate(
            { _id: 'jwt' },
            {
                $setOnInsert: {
                    cookieSecret: randomBytes(64).toString('hex'),
                    headerSecret: randomBytes(64).toString('hex'),
                },
            },
            { upsert: true, returnDocument: 'after' },
        );
    return { cookieSecret: doc!.cookieSecret, headerSecret: doc!.headerSecret };
};

export const getAuthSecrets = (): Promise<AuthSecrets> => {
    secrets ??= loadAuthSecrets().catch((error) => {
        secrets = undefined;
        throw error;
    });
    return secrets;
};

export const cookieSecret = async () => (await getAuthSecrets()).cookieSecret;
export const headerSecret = async () => (await getAuthSecrets()).headerSecret;

// a token is valid only on the instance that issued it
export const isFromAnotherTenant = async (ctx: any, token: any) =>
    token?.tenant !== ctx.tenant;
