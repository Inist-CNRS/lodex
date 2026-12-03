import crypto from 'node:crypto';
import config from 'config';
import getLogger from './services/logger';

const cache = new Map();
const pending = new Map();

// Génération de la clé de cache
const getCacheKey = (cookie) =>
    crypto.createHash('sha256').update(cookie).digest('hex');

// Calcul de l'expiration avec randomisation
const getExpiration = () =>
    Date.now() +
    config.get('forwardAuth.cache.ttl') +
    Math.random() * config.get('forwardAuth.cache.jitter');

// Récupération des informations utilisateur
const getUser = async (cookie, ip) => {
    const key = getCacheKey(cookie);
    const now = Date.now();

    // Vérification du cache
    const cached = cache.get(key);

    if (cached && cached.expiresAt > now) {
        return cached.user;
    }

    if (cached) {
        cache.delete(key);
    }

    // Une requête identique est déjà en cours
    if (pending.has(key)) {
        return pending.get(key);
    }

    // Interrogation authFede
    const request = fetch(config.get('forwardAuth.url'), {
        headers: {
            Cookie: cookie,
            'X-Forwarded-For': ip,
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(config.get('forwardAuth.timeout')),
    })
        .then(async (response) => {
            if (!response.ok) {
                return null;
            }

            const data = await response.json();

            const user = {
                id: data._id,
                email: data._email,
                displayName: data._displayName,
                firstName: data._firstName,
                lastName: data._lastName,
                institution: data._institution,
                organisation: data._o,
                ou: data._ou,
                eppn: data._eppn,
                affiliation: data._affiliation,
            };

            // Nettoyage des entrées expirées
            for (const [k, v] of cache) {
                if (v.expiresAt <= Date.now()) {
                    cache.delete(k);
                }
            }

            // Limitation de la taille du cache
            if (cache.size >= config.get('forwardAuth.cache.maxsize')) {
                cache.delete(cache.keys().next().value);
            }

            // Mise en cache
            cache.set(key, {
                user,
                expiresAt: getExpiration(),
            });

            return user;
        })
        .finally(() => {
            pending.delete(key);
        });

    pending.set(key, request);

    return request;
};

// Middleware Koa
const authMiddleware = async (ctx, next) => {
    try {
        const logger = getLogger(ctx.tenant);
        const cookie = ctx.headers.cookie || '';

        if (!cookie) {
            ctx.status = 401;
            return;
        }

        const user = await getUser(cookie, ctx.ip);

        if (!user) {
            if (ctx.accepts('html') && !ctx.path.startsWith('/api/')) {
                ctx.redirect(
                    `/auth/login?returnTo=${encodeURIComponent(ctx.originalUrl)}`,
                );
                return;
            }

            ctx.status = 401;
            return;
        }

        // Mise à disposition des informations utilisateur
        ctx.state.user = user;

        await next();
    } catch (err) {
        logger.error('Auth middleware error:', err.message);
        ctx.status = 503;
    }
};

export default authMiddleware;
