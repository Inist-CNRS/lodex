import Koa from 'koa';
import route from 'koa-route';
import config from 'config';
import getLogger from '../services/logger.ts';
import { getUser } from '../services/authMiddleware';

// RFC 6265 : les seuls caractères autorisés dans un nom de cookie
const COOKIE_NAME_REGEXP = /^[\w!#$%&'*+\-.^`|~]+$/;

// Détermine l'URL publique de l'application
const getPublicUrl = (ctx) => {
    const host = ctx.get('x-forwarded-host').split(',')[0].trim() || ctx.host;

    const protocol =
        ctx.get('x-forwarded-proto').split(',')[0].trim() || ctx.protocol;

    return `${protocol}://${host}`;
};

const app = new Koa();

// Login : redirection vers authFede
app.use(
    route.get('/login', (ctx) => {
        const logger = getLogger(ctx.tenant);
        const callbackUrl = `${getPublicUrl(ctx)}/auth/callback`;
        const returnTo = ctx.query.returnTo || '/';

        const target = `${callbackUrl}?returnTo=${encodeURIComponent(returnTo)}`;

        const redirect = `${config.get('forwardAuth.url')}/?target=${encodeURIComponent(target)}`;

        logger.info(`Auth login vers ${redirect}`);

        ctx.redirect(redirect);
    }),
);

// Callback : récupération et installation du cookie
app.use(
    route.get('/callback', async (ctx) => {
        const logger = getLogger(ctx.tenant);
        const cookieRaw = String(ctx.query.cookie || '');
        const separator = cookieRaw.indexOf('=');

        const reject = (status, message) => {
            logger.error(`Auth callback : ${message}`);
            ctx.status = status;
            ctx.body = message;
        };

        if (
            separator <= 0 ||
            !cookieRaw.startsWith(config.get('forwardAuth.cookiePrefix'))
        ) {
            return reject(400, 'cookie manquant ou invalide');
        }

        const cookieName = cookieRaw.slice(0, separator);
        const cookieValue = cookieRaw.slice(separator + 1);

        if (!COOKIE_NAME_REGEXP.test(cookieName)) {
            return reject(400, 'nom de cookie invalide');
        }

        // Un cookie énorme serait refusé par le navigateur ou ferait dépasser
        // la taille max des headers à la requête suivante
        if (cookieRaw.length > config.get('forwardAuth.maxCookieLength')) {
            return reject(413, 'cookie trop volumineux');
        }

        // Le cookie dans l'URL n'est qu'une affirmation : seul authFede peut la
        // confirmer. Sans cette vérification, un lien /auth/callback?cookie=_shibsession_evil=x
        // connecterait n'importe qui sous le compte de l'attaquant.
        let user;
        try {
            user = await getUser(`${cookieName}=${cookieValue}`, ctx.ip);
        } catch (error) {
            logger.error('Auth callback : authFede injoignable', error.message);
            ctx.status = 503;
            ctx.body = "Service d'authentification indisponible";
            return;
        }
        if (!user) {
            return reject(401, 'cookie rejeté par authFede');
        }

        // TLS se termine sur le reverse proxy : sans cela, le cookie secure est refusé
        ctx.cookies.secure = true;
        ctx.cookies.set(cookieName, cookieValue, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            overwrite: true,
        });

        const returnTo = String(ctx.query.returnTo || '/');

        // Évite les redirections externes
        const redirect =
            returnTo.startsWith('/') && !returnTo.startsWith('//')
                ? returnTo
                : '/';

        // This response is reached with the session cookie in the query
        // string: never let the browser send this URL as a Referer to the
        // page loaded after the redirect (it would land in the logs again).
        ctx.set('Referrer-Policy', 'no-referrer');

        logger.info(`Auth callback vers ${redirect}`);

        ctx.redirect(redirect);
    }),
);

export default app;
