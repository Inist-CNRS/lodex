import config from 'config';

// The only place where the public URL of the application is computed:
// the configured `baseURL`, else the local address of the server.
export const getBaseUrl = (): string => {
    const configured = config.has('baseURL')
        ? String(config.get('baseURL')).trim()
        : '';

    return (configured || `http://localhost:${config.get('port')}`).replace(
        /\/+$/,
        '',
    );
};
