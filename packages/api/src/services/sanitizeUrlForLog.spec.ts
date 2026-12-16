import { sanitizeUrlForLog } from './sanitizeUrlForLog';

describe('sanitizeUrlForLog', () => {
    it('should return the url unchanged when there is no query string', () => {
        expect(sanitizeUrlForLog('/auth/callback')).toBe('/auth/callback');
        expect(sanitizeUrlForLog('/api/run?')).toBe('/api/run?');
    });

    it('should return an empty string unchanged', () => {
        expect(sanitizeUrlForLog('')).toBe('');
    });

    it('should keep non-sensitive query parameters', () => {
        const url = '/api/run?sortBy=name&sortDir=asc&returnTo=%2Fpage';
        expect(sanitizeUrlForLog(url)).toBe(url);
    });

    it('should mask the cookie parameter of the Shibboleth callback', () => {
        expect(
            sanitizeUrlForLog(
                '/auth/callback?cookie=_shibsession_abc%3Dxyz&returnTo=%2Finstances%2Fstart%2F',
            ),
        ).toBe('/auth/callback?cookie=***&returnTo=%2Finstances%2Fstart%2F');
    });

    it('should mask every occurrence of a sensitive parameter', () => {
        expect(sanitizeUrlForLog('/p?cookie=a&cookie=b&x=1')).toBe(
            '/p?cookie=***&x=1',
        );
    });

    it('should match parameter names case-insensitively', () => {
        expect(sanitizeUrlForLog('/p?Cookie=abc&TOKEN=def')).toBe(
            '/p?Cookie=***&TOKEN=***',
        );
    });

    it.each([
        'token',
        'access_token',
        'refresh_token',
        'id_token',
        'api_key',
        'apikey',
        'password',
        'secret',
    ])('should mask the %s parameter', (name) => {
        expect(sanitizeUrlForLog(`/p?${name}=s3cr3t&keep=1`)).toBe(
            `/p?${name}=***&keep=1`,
        );
    });

    it('should mask the sensitive parameters of a full referer URL', () => {
        expect(
            sanitizeUrlForLog(
                'https://lodex.example.org/auth/callback?cookie=_shibsession_abc%3Dxyz&returnTo=%2F',
            ),
        ).toBe(
            'https://lodex.example.org/auth/callback?cookie=***&returnTo=%2F',
        );
    });

    it('should mask the fragment', () => {
        expect(sanitizeUrlForLog('/p?cookie=abc#access_token=xyz')).toBe(
            '/p?cookie=***#***',
        );
        expect(sanitizeUrlForLog('/p?a=1#section')).toBe('/p?a=1#***');
    });
});
