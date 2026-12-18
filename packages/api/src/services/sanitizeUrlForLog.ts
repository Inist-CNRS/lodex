// The Shibboleth callback comes back as /auth/callback?cookie=_shibsession_...=...:
// the session cookie travels in the query string, which the server logs
// (url: ctx.url in app.ts) and the reverse proxy logs too. Any URL written
// to the logs goes through this function: the values of sensitive query
// parameters are masked, the rest is kept for debugging.
const SENSITIVE_QUERY_PARAMS = new Set([
    'cookie',
    'token',
    'access_token',
    'refresh_token',
    'id_token',
    'api_key',
    'apikey',
    'password',
    'secret',
]);

export const MASK = '***';

export const sanitizeUrlForLog = (url: string): string => {
    if (!url) {
        return url;
    }

    const queryStart = url.indexOf('?');
    if (queryStart === -1) {
        return url;
    }

    const base = url.slice(0, queryStart);
    let query = url.slice(queryStart + 1);

    // a fragment never reaches the server, but a Referer header can carry
    // one: mask it as a whole
    let fragment = '';
    const fragmentStart = query.indexOf('#');
    if (fragmentStart !== -1) {
        fragment = query.slice(fragmentStart + 1);
        query = query.slice(0, fragmentStart);
    }

    const params = new URLSearchParams(query);
    let masked = fragment !== '';
    for (const key of new Set(params.keys())) {
        if (SENSITIVE_QUERY_PARAMS.has(key.toLowerCase())) {
            params.set(key, MASK);
            masked = true;
        }
    }

    if (!masked) {
        return url;
    }

    return `${base}?${params.toString()}${fragment ? `#${MASK}` : ''}`;
};
