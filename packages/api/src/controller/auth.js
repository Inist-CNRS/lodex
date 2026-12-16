import Koa from 'koa';
import route from 'koa-route';
import config from 'config';
import getLogger from '../services/logger.ts';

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
    route.get('/callback', (ctx) => {
        const logger = getLogger(ctx.tenant);
        const cookieRaw = String(ctx.query.cookie || '');
        const separator = cookieRaw.indexOf('=');

        if (
            separator <= 0 ||
            !cookieRaw.startsWith(config.get('forwardAuth.cookiePrefix'))
        ) {
            logger.error('Auth callback : cookie manquant ou invalide');
            ctx.status = 400;
            ctx.body = 'Missing cookie parameter';
            return;
        }

        const cookieName = cookieRaw.slice(0, separator);
        const cookieValue = cookieRaw.slice(separator + 1);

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
