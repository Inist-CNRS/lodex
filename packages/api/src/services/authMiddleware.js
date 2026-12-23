import crypto from 'node:crypto';
import config from 'config';
import getLogger from '../services/logger.ts';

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

// Récupération des informations utilisateur (aussi utilisée par /auth/callback
// pour valider le cookie reçu dans l'URL avant de l'installer)
export const getUser = async (cookie, ip) => {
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
    const request = fetch(`${config.get('forwardAuth.url')}/`, {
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

// Les autres cookies (jetons Lodex compris) ne doivent pas sortir de l'application
const getSessionCookies = (header) =>
    header
        .split(';')
        .map((cookie) => cookie.trim())
        .filter((cookie) =>
            cookie.startsWith(config.get('forwardAuth.cookiePrefix')),
        )
        .join('; ');

// Middleware Koa
const authMiddleware = async (ctx, next) => {
    // seule une désactivation explicite ouvre l'accès
    if (config.get('forwardAuth.enabled') === false) {
        return next();
    }

    const logger = getLogger(ctx.tenant);
    try {
        const cookie = getSessionCookies(ctx.headers.cookie || '');

        const user = cookie ? await getUser(cookie, ctx.ip) : null;

        if (!user) {
            // seule une navigation peut être redirigée vers la connexion
            if (
                ctx.method === 'GET' &&
                ctx.accepts('html') &&
                !ctx.path.startsWith('/api/')
            ) {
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
