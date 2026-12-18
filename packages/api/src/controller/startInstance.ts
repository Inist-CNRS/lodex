import { randomBytes } from 'crypto';
import config from 'config';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
import { z } from 'zod';

import { checkForbiddenNames, cleanUpTenantName } from '@lodex/common';
import { getBaseUrl } from '../services/baseUrl';
import { acquireCreationLock } from '../services/creationLock';
import getLogger from '../services/logger';
import { getInstanceCreationMail } from '../services/mail/getInstanceCreationMail';
import { sendMail } from '../services/mail/mailer';
import mongoClient, { mongoDatabasePrefix } from '../services/mongoClient';
import { createTenant, removeTenant } from '../services/tenantLifecycle';
import { getClientIp } from './api/clientError';
import authMiddleware from '../services/authMiddleware';
import {
    checkAuthorDailyQuota,
    consumeAuthorDailyQuota,
} from '../services/startInstanceQuota';

const requestSchema = z.object({
    name: z.string().min(1),
    // only a fallback: with a Shibboleth session, the identity and the mail
    // address come from the session, not from what the form says
    email: z.string().trim().max(254).email().optional(),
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

const getClientDescription = (ctx: any) =>
    `IP : ${getClientIp(ctx)} - Navigateur : ${ctx.get('user-agent').slice(0, 300) || 'inconnu'}`;

// Error codes, not sentences: the page translates them according to the
// browser language (translations.tsv), the server stays language-neutral
export type StartInstanceErrorCode =
    | 'feature_disabled'
    | 'forbidden'
    | 'name_required'
    | 'email_required'
    | 'email_invalid'
    | 'name_not_allowed'
    | 'name_taken'
    | 'too_many_requests'
    | 'daily_quota_exceeded'
    | 'creation_failed';

const fail = (
    ctx: any,
    status: number,
    error: StartInstanceErrorCode,
    params: Record<string, unknown> = {},
) => {
    ctx.status = status;
    ctx.body = { error, ...params };
};

// CORS accepts any origin: another site must not use the session of a visitor
const isFromAnotherSite = (ctx: any) => {
    const fetchSite = ctx.get('sec-fetch-site');
    return Boolean(fetchSite) && fetchSite !== 'same-origin';
};

// Values known from the session, used to prefill the form
export const getStartInstance = async (ctx: any) => {
    if (isFromAnotherSite(ctx)) {
        return fail(ctx, 403, 'forbidden');
    }

    ctx.set('Cache-Control', 'no-store');
    ctx.body = { email: ctx.state.user?.email ?? '' };
};

export const postStartInstance = async (ctx: any) => {
    if (isFromAnotherSite(ctx)) {
        return fail(ctx, 403, 'forbidden');
    }

    const validation = requestSchema.safeParse(ctx.request.body);
    if (!validation.success) {
        const isEmail = validation.error.issues[0]?.path[0] === 'email';
        return fail(ctx, 400, isEmail ? 'email_invalid' : 'name_required');
    }
    const { name } = validation.data;

    // Qui crée l'instance ? Seule la session Shibboleth en est la preuve : le
    // mail tapé dans le formulaire peut être celui de n'importe qui, et le
    // mot de passe ne doit partir qu'à une adresse vérifiée. Avec une session,
    // l'auteur (eppn) et le destinataire du mail viennent de la session ;
    // sans session (route protégée par un proxy filtrant), du formulaire.
    const sessionUser = ctx.state?.user;
    const author = sessionUser
        ? sessionUser.eppn || sessionUser.email
        : validation.data.email;
    const mailTo = sessionUser
        ? sessionUser.email || sessionUser.eppn
        : validation.data.email;
    if (!author || !mailTo) {
        return fail(ctx, 400, 'email_required');
    }

    // same constraints as the form of the administrator
    if (
        name !== cleanUpTenantName(name, String(mongoDatabasePrefix())) ||
        checkForbiddenNames(name)
    ) {
        return fail(ctx, 400, 'name_not_allowed', { name });
    }

    // Per-identity daily quota, checked before the global lock: an author who
    // already created his instances of the day must not take the slot of the
    // others
    const quota = await checkAuthorDailyQuota(author);
    if (!quota.allowed) {
        return fail(ctx, 429, 'daily_quota_exceeded', { limit: quota.limit });
    }

    let lock: Awaited<ReturnType<typeof acquireCreationLock>> | undefined;
    let creationStarted = false;

    const password = randomBytes(12).toString('base64url');
    try {
        lock = await acquireCreationLock(CREATION_INTERVAL);
        if (lock.wait > 0) {
            ctx.set('Retry-After', String(Math.ceil(lock.wait / 1000)));
            return fail(ctx, 429, 'too_many_requests', {
                minutes: Math.ceil(lock.wait / 60000),
            });
        }

        if (
            (await ctx.tenantCollection.count({ name })) ||
            (await hasRemainingData(name))
        ) {
            return fail(ctx, 409, 'name_taken', { name });
        }

        // the creation is real from here: it consumes one slot of the
        // author's daily quota
        await consumeAuthorDailyQuota(author);

        // from here the lock is kept, even on failure: otherwise a script
        // could create and remove instances in a loop with undeliverable mails
        creationStarted = true;
        try {
            await createTenant(ctx.tenantCollection, {
                name,
                description: getClientDescription(ctx),
                author,
                username: name,
                password,
            });
            await sendMail({
                to: mailTo,
                ...getInstanceCreationMail({
                    name,
                    instanceUrl: `${getBaseUrl()}/instance/${name}`,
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
        // the address the password was actually sent to (the session one,
        // which may differ from the one typed in the form)
        ctx.body = { name, email: mailTo };
    } catch (error) {
        getLogger().error(`Failed to start the instance ${name}`, error);
        fail(ctx, 500, 'creation_failed');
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
        return fail(ctx, 404, 'feature_disabled');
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
