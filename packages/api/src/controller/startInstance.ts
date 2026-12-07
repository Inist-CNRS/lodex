import { randomBytes } from 'crypto';
import config from 'config';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
import { z } from 'zod';

import { checkForbiddenNames, cleanUpTenantName } from '@lodex/common';
import { acquireCreationLock } from '../services/creationLock';
import getLogger from '../services/logger';
import { getInstanceCreationMail } from '../services/mail/getInstanceCreationMail';
import { sendMail } from '../services/mail/mailer';
import mongoClient, { mongoDatabasePrefix } from '../services/mongoClient';
import { createTenant, removeTenant } from '../services/tenantLifecycle';
import { getClientIp } from './api/clientError';
import authMiddleware from '../services/authMiddleware';

const requestSchema = z.object({
    name: z.string().min(1),
    email: z.string().trim().max(254).email(),
});

const CREATION_INTERVAL = 5 * 60 * 1000;
// One creation per interval for all visitors: an ip filter cannot stop a script
// running from an allowed address.

// A tenant deleted without its database leaves its data behind: its name must
// not be given to an anonymous visitor, who would then own this data.
const hasRemainingData = async (name: string) => {
    const db = await mongoClient(name);
    const collections = await db
        .listCollections({}, { nameOnly: true })
        .toArray();
    for (const collection of collections) {
        if (await db.collection(collection.name).findOne({})) {
            return true;
        }
    }
    return false;
};

// Only the configured public URL: the headers of a request can be forged to
// send a link to another site
const getPublicUrl = () => {
    const url = config.has('baseURL') ? String(config.get('baseURL')) : '';
    return /^https?:\/\/[^/]/.test(url) ? url.replace(/\/+$/, '') : null;
};

const getClientDescription = (ctx: any) =>
    `IP : ${getClientIp(ctx)} - Navigateur : ${ctx.get('user-agent').slice(0, 300) || 'inconnu'}`;

const fail = (ctx: any, status: number, error: string) => {
    ctx.status = status;
    ctx.body = { error };
};

// CORS accepts any origin: another site must not use the session of a visitor
const isFromAnotherSite = (ctx: any) => {
    const fetchSite = ctx.get('sec-fetch-site');
    return Boolean(fetchSite) && fetchSite !== 'same-origin';
};

// Values known from the session, used to prefill the form
export const getStartInstance = async (ctx: any) => {
    if (isFromAnotherSite(ctx)) {
        return fail(ctx, 403, 'Requête refusée.');
    }

    ctx.set('Cache-Control', 'no-store');
    ctx.body = { email: ctx.state.user?.email ?? '' };
};

export const postStartInstance = async (ctx: any) => {
    if (isFromAnotherSite(ctx)) {
        return fail(ctx, 403, 'Requête refusée.');
    }

    const validation = requestSchema.safeParse(ctx.request.body);
    if (!validation.success) {
        const isEmail = validation.error.issues[0]?.path[0] === 'email';
        return fail(
            ctx,
            400,
            isEmail
                ? 'L’adresse mail n’est pas valide.'
                : 'Le nom de l’instance est obligatoire.',
        );
    }
    const { name, email } = validation.data;

    // same constraints as the form of the administrator
    if (
        name !== cleanUpTenantName(name, String(mongoDatabasePrefix())) ||
        checkForbiddenNames(name)
    ) {
        return fail(ctx, 400, `Le nom « ${name} » n’est pas autorisé.`);
    }

    const publicUrl = getPublicUrl();
    if (!publicUrl) {
        getLogger().error('Cannot start an instance: baseURL is not set');
        return fail(
            ctx,
            503,
            'La création d’instance n’est pas configurée sur ce serveur.',
        );
    }

    let lock: Awaited<ReturnType<typeof acquireCreationLock>> | undefined;
    let creationStarted = false;

    const password = randomBytes(12).toString('base64url');
    try {
        lock = await acquireCreationLock(CREATION_INTERVAL);
        if (lock.wait > 0) {
            ctx.set('Retry-After', String(Math.ceil(lock.wait / 1000)));
            return fail(
                ctx,
                429,
                `Une seule instance peut être créée toutes les 5 minutes. Veuillez réessayer dans ${Math.ceil(lock.wait / 60000)} min.`,
            );
        }

        if (
            (await ctx.tenantCollection.count({ name })) ||
            (await hasRemainingData(name))
        ) {
            return fail(ctx, 409, `Le nom « ${name} » n’est pas disponible.`);
        }

        // from here the lock is kept, even on failure: otherwise a script
        // could create and remove instances in a loop with undeliverable mails
        creationStarted = true;
        try {
            await createTenant(ctx.tenantCollection, {
                name,
                description: getClientDescription(ctx),
                author: email,
                username: name,
                password,
            });
            await sendMail({
                to: email,
                ...getInstanceCreationMail({
                    name,
                    instanceUrl: `${publicUrl}/instance/${name}`,
                    username: name,
                    password,
                }),
            });
        } catch (error) {
            // without the mail nobody knows the password: the instance is
            // removed, and its name stays available. The random password
            // identifies the tenant created by this request.
            const tenant = await ctx.tenantCollection.findOne({
                name,
                password,
            });
            if (tenant) {
                await removeTenant(ctx.tenantCollection, tenant, true);
            }
            throw error;
        }

        ctx.status = 201;
        ctx.body = { name };
    } catch (error) {
        getLogger().error(`Failed to start the instance ${name}`, error);
        fail(
            ctx,
            500,
            'La création de l’instance ou l’envoi du mail a échoué. Veuillez réessayer plus tard.',
        );
    } finally {
        if (!creationStarted) {
            await lock?.release?.();
        }
    }
};

// The route is anonymous: it only exists when the configuration enables it,
// once a proxy filtering its access is in place
export const requireActivation = async (ctx: any, next: any) => {
    if (config.get('activateStartInstance') !== true) {
        return fail(
            ctx,
            404,
            'La création d’instance n’est pas activée sur ce serveur.',
        );
    }
    await next();
};

const app = new Koa();

app.use(requireActivation);
app.use(authMiddleware);
app.use(koaBodyParser());
app.use(route.get('/', getStartInstance));
app.use(route.post('/', postStartInstance));

export default app;
