import config from 'config';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import {
    getStartInstance,
    postStartInstance,
    requireActivation,
} from './startInstance';
import { sendMail } from '../services/mail/mailer';
import mongoClient from '../services/mongoClient';
import { getUploadDir } from '../services/uploadCancellation';
import { createTenant, removeTenant } from '../services/tenantLifecycle';
import {
    checkAuthorDailyQuota,
    consumeAuthorDailyQuota,
} from '../services/startInstanceQuota';

jest.mock('../services/uploadCancellation', () => ({
    getUploadDir: jest.fn(),
}));
jest.mock('../services/mail/mailer', () => ({ sendMail: jest.fn() }));
jest.mock('../services/mongoClient', () => ({
    __esModule: true,
    default: jest.fn(),
    mongoDatabasePrefix: () => 'lodex',
}));
jest.mock('../services/tenantLifecycle', () => ({
    createTenant: jest.fn(),
    removeTenant: jest.fn(),
}));
jest.mock('../services/startInstanceQuota', () => ({
    checkAuthorDailyQuota: jest.fn().mockResolvedValue({ allowed: true }),
    consumeAuthorDailyQuota: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../services/logger', () => ({
    __esModule: true,
    default: () => ({ error: jest.fn() }),
}));

const mockDatabase = (documents: Record<string, unknown> = {}) => {
    jest.mocked(mongoClient).mockResolvedValue({
        listCollections: () => ({
            toArray: async () =>
                Object.keys(documents).map((name) => ({ name })),
        }),
        collection: (name: string) => ({
            findOne: async () => documents[name],
        }),
    } as any);
};

const createContext = (
    body: unknown,
    headers: Record<string, string> = {},
) => ({
    request: { body, origin: 'http://lodex.test', ip: '10.0.0.1' },
    get: (header: string) => headers[header.toLowerCase()] ?? '',
    set: jest.fn(),
    status: 404,
    body: undefined as any,
    tenantCollection: {
        count: jest.fn().mockResolvedValue(0),
        findOne: jest.fn().mockResolvedValue({ name: 'my-instance' }),
    },
});

const validBody = { name: 'my-instance', email: 'jane@example.org' };

describe('getStartInstance', () => {
    it.each([
        [{ email: 'jane@example.org' }, 'jane@example.org'],
        [{}, ''],
        [undefined, ''],
    ])('should give the email of the user %j', async (user, email) => {
        const ctx = { ...createContext(undefined), state: { user } };

        await getStartInstance(ctx);

        expect(ctx.body).toStrictEqual({ email });
        expect(ctx.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
    });

    it('should not give the email to another site', async () => {
        const ctx = {
            ...createContext(undefined, { 'sec-fetch-site': 'same-site' }),
            state: { user: { email: 'jane@example.org' } },
        };

        await getStartInstance(ctx);

        expect(ctx.status).toBe(403);
        expect(ctx.body).not.toHaveProperty('email');
    });
});

describe('postStartInstance', () => {
    let dir: string;
    let configSpies: jest.SpyInstance[];

    const mockPublicUrl = (url: string) => {
        configSpies = [
            jest.spyOn(config, 'has').mockReturnValue(true),
            jest.spyOn(config, 'get').mockReturnValue(url),
        ];
    };

    // as if the lock had been taken this long ago
    const ageLock = async (age: number) => {
        const date = new Date(Date.now() - age);
        for (const file of await fs.readdir(dir)) {
            await fs.utimes(path.join(dir, file), date, date);
        }
    };

    afterEach(async () => {
        configSpies.forEach((spy) => spy.mockRestore());
        await fs.rm(dir, { recursive: true, force: true });
    });

    beforeEach(async () => {
        jest.clearAllMocks();
        dir = await fs.mkdtemp(path.join(os.tmpdir(), 'start-instance-'));
        jest.mocked(getUploadDir).mockReturnValue(dir);
        mockDatabase({ configTenant: null });
        mockPublicUrl('http://lodex.test');
    });

    it('should create the instance and send its link and password by mail', async () => {
        const ctx = createContext(validBody, {
            'user-agent': 'Firefox',
            'x-forwarded-for': '9.9.9.9',
        });

        await postStartInstance(ctx);

        expect(ctx.status).toBe(201);
        expect(ctx.body).toStrictEqual({
            name: 'my-instance',
            email: 'jane@example.org',
        });
        const tenant = jest.mocked(createTenant).mock.calls[0]![1];
        expect(tenant).toMatchObject({
            name: 'my-instance',
            author: 'jane@example.org',
            username: 'my-instance',
            description: 'IP : 9.9.9.9 - Navigateur : Firefox',
        });
        expect(tenant.password).toHaveLength(16);
        const mail = jest.mocked(sendMail).mock.calls[0]![0];
        expect(mail.to).toBe('jane@example.org');
        expect(mail.text).toContain('http://lodex.test/instance/my-instance');
        expect(mail.text).toContain('Identifiant : my-instance');
        expect(mail.text).toContain(`Mot de passe : ${tenant.password}`);
    });

    it('should record the Shibboleth identity and send the password to the session address, not the form one', async () => {
        const ctx = {
            ...createContext(
                { name: 'my-instance', email: 'mallory@example.org' },
                { 'user-agent': 'Firefox' },
            ),
            state: {
                user: { email: 'jane.doe@univ.fr', eppn: 'jane@univ.fr' },
            },
        };

        await postStartInstance(ctx);

        expect(ctx.status).toBe(201);
        expect(ctx.body).toStrictEqual({
            name: 'my-instance',
            email: 'jane.doe@univ.fr',
        });
        const tenant = jest.mocked(createTenant).mock.calls[0]![1];
        expect(tenant).toMatchObject({
            name: 'my-instance',
            author: 'jane@univ.fr',
        });
        const mail = jest.mocked(sendMail).mock.calls[0]![0];
        expect(mail.to).toBe('jane.doe@univ.fr');
        expect(mail.text).toContain(`Mot de passe : ${tenant.password}`);
    });

    it('should fall back to the eppn when the session has no email', async () => {
        const ctx = {
            ...createContext(validBody),
            state: { user: { eppn: 'jane@univ.fr' } },
        };

        await postStartInstance(ctx);

        expect(ctx.status).toBe(201);
        expect(jest.mocked(createTenant).mock.calls[0]![1].author).toBe(
            'jane@univ.fr',
        );
        expect(jest.mocked(sendMail).mock.calls[0]![0].to).toBe('jane@univ.fr');
    });

    it('should ignore the headers of the request in the link', async () => {
        configSpies.forEach((spy) => spy.mockRestore());
        mockPublicUrl('https://lodex.example.org/');
        const ctx = createContext(validBody, {
            origin: 'https://evil.example.org',
        });

        await postStartInstance(ctx);

        expect(jest.mocked(sendMail).mock.calls[0]![0].text).toContain(
            'Adresse de l’instance : https://lodex.example.org/instance/my-instance',
        );
    });

    it('should link to the local address when no public URL is configured', async () => {
        configSpies.forEach((spy) => spy.mockRestore());
        configSpies = [
            jest.spyOn(config, 'has').mockReturnValue(false),
            jest.spyOn(config, 'get').mockReturnValue(4000),
        ];

        await postStartInstance(createContext(validBody));

        expect(jest.mocked(sendMail).mock.calls[0]![0].text).toContain(
            'http://localhost:4000/instance/my-instance',
        );
    });

    it.each(['cross-site', 'same-site'])(
        'should refuse a %s request with the forbidden code',
        async (site) => {
            const ctx = createContext(validBody, { 'sec-fetch-site': site });

            await postStartInstance(ctx);

            expect(ctx.status).toBe(403);
            expect(ctx.body.error).toBe('forbidden');
            expect(createTenant).not.toHaveBeenCalled();
        },
    );

    it.each([
        {
            body: { name: '', email: 'jane@example.org' },
            code: 'name_required',
        },
        {
            body: { name: 'My Instance', email: 'jane@example.org' },
            code: 'name_not_allowed',
        },
        {
            body: { name: '-instance', email: 'jane@example.org' },
            code: 'name_not_allowed',
        },
        {
            body: { name: 'a'.repeat(58), email: 'jane@example.org' },
            code: 'name_not_allowed',
        },
        {
            body: { name: 'admin', email: 'jane@example.org' },
            code: 'name_not_allowed',
        },
        {
            body: { name: 'default', email: 'jane@example.org' },
            code: 'name_not_allowed',
        },
        { body: { name: 'my-instance', email: 'jane' }, code: 'email_invalid' },
        {
            body: {
                name: 'my-instance',
                email: 'a@example.org, b@example.org',
            },
            code: 'email_invalid',
        },
        // no Shibboleth session: the form email is required
        { body: { name: 'my-instance' }, code: 'email_required' },
    ])('should refuse %j with the $code code', async ({ body, code }) => {
        const ctx = createContext(body);

        await postStartInstance(ctx);

        expect(ctx.status).toBe(400);
        expect(ctx.body.error).toBe(code);
        expect(createTenant).not.toHaveBeenCalled();
    });

    it('should refuse an author over his daily quota without taking the global lock', async () => {
        jest.mocked(checkAuthorDailyQuota).mockResolvedValueOnce({
            allowed: false,
            limit: 10,
        });

        const overQuota = createContext(validBody);
        await postStartInstance(overQuota);

        expect(overQuota.status).toBe(429);
        expect(overQuota.body.error).toBe('daily_quota_exceeded');
        expect(overQuota.body.limit).toBe(10);
        expect(createTenant).not.toHaveBeenCalled();
        expect(consumeAuthorDailyQuota).not.toHaveBeenCalled();

        // the global lock was not consumed: another author can create at once
        const other = createContext({ ...validBody, name: 'other' });
        await postStartInstance(other);

        expect(other.status).toBe(201);
        expect(checkAuthorDailyQuota).toHaveBeenCalledWith('jane@example.org');
        expect(consumeAuthorDailyQuota).toHaveBeenCalledWith(
            'jane@example.org',
        );
    });

    it('should allow only one creation every 5 minutes', async () => {
        await postStartInstance(createContext(validBody));

        await ageLock(4 * 60 * 1000);
        const tooSoon = createContext({ ...validBody, name: 'other' });
        await postStartInstance(tooSoon);

        expect(tooSoon.status).toBe(429);
        expect(tooSoon.body.error).toBe('too_many_requests');
        expect(tooSoon.body.minutes).toBe(1);
        expect(tooSoon.set).toHaveBeenCalledWith('Retry-After', '60');
        expect(createTenant).toHaveBeenCalledTimes(1);

        await ageLock(5 * 60 * 1000);
        const later = createContext({ ...validBody, name: 'other' });
        await postStartInstance(later);

        expect(later.status).toBe(201);
    });

    it('should refuse simultaneous creations', async () => {
        const first = createContext(validBody);
        const second = createContext({ ...validBody, name: 'other' });

        await Promise.all([
            postStartInstance(first),
            postStartInstance(second),
        ]);

        expect([first.status, second.status].sort()).toStrictEqual([201, 429]);
    });

    it('should not make the visitor wait after a refused name', async () => {
        const taken = createContext(validBody);
        taken.tenantCollection.count.mockResolvedValue(1);
        await postStartInstance(taken);

        const retry = createContext({ ...validBody, name: 'other' });
        await postStartInstance(retry);

        expect(retry.status).toBe(201);
    });

    it('should refuse the name of an existing instance', async () => {
        const ctx = createContext(validBody);
        ctx.tenantCollection.count.mockResolvedValue(1);

        await postStartInstance(ctx);

        expect(ctx.status).toBe(409);
        expect(ctx.body.error).toBe('name_taken');
        expect(ctx.body.name).toBe('my-instance');
        expect(createTenant).not.toHaveBeenCalled();
    });

    it('should refuse a name whose database still holds data', async () => {
        mockDatabase({ publishedDataset: { uri: 'uid:/1' } });
        const ctx = createContext(validBody);

        await postStartInstance(ctx);

        expect(ctx.status).toBe(409);
        expect(ctx.body.error).toBe('name_taken');
        expect(createTenant).not.toHaveBeenCalled();
    });

    it('should remove the instance when the mail cannot be sent', async () => {
        jest.mocked(sendMail).mockRejectedValueOnce(new Error('SMTP down'));
        const ctx = createContext(validBody);

        await postStartInstance(ctx);

        expect(ctx.status).toBe(500);
        expect(ctx.body.error).toBe('creation_failed');
        expect(removeTenant).toHaveBeenCalledWith(
            ctx.tenantCollection,
            { name: 'my-instance' },
            true,
        );

        const retry = createContext(validBody);
        await postStartInstance(retry);
        expect(retry.status).toBe(429);
    });
});

describe('requireActivation', () => {
    it('should hide the route by default', async () => {
        const ctx = createContext(validBody);
        const next = jest.fn();

        await requireActivation(ctx, next);

        expect(ctx.status).toBe(404);
        expect(ctx.body.error).toBe('feature_disabled');
        expect(next).not.toHaveBeenCalled();
    });

    it('should open the route when the configuration enables it', async () => {
        const get = jest.spyOn(config, 'get').mockReturnValue(true);
        const next = jest.fn();

        await requireActivation(createContext(validBody), next);

        get.mockRestore();
        expect(next).toHaveBeenCalled();
    });
});
