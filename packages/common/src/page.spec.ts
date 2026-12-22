import { getSlugError, slugify } from './page';

describe('page', () => {
    describe('slugify', () => {
        it.each([
            ['Animaux marins', 'animaux-marins'],
            ['Chiffres clés 2024', 'chiffres-cles-2024'],
            ["L'été", 'l-ete'],
            ['B2B', 'b2b'],
            ['  snake_case  ', 'snake-case'],
            ['***', ''],
            ['海洋', ''],
        ])('should turn %s into "%s"', (name, slug) => {
            expect(slugify(name)).toBe(slug);
        });
    });

    describe('getSlugError', () => {
        it.each(['animaux-marins', 'a', '2024', 'graphs'])(
            'should accept %s',
            (slug) => {
                expect(getSlugError(slug)).toBeUndefined();
            },
        );

        it.each(['', '/a', 'A', 'a--b', '-a', 'a-', 'a.html', 'é', 'a/b'])(
            'should refuse the malformed "%s"',
            (slug) => {
                expect(getSlugError(slug)).toBe('page_slug_invalid');
            },
        );

        it.each([
            'graph',
            'resource',
            'ai-search',
            'administration',
            'login-help',
            'error-404',
        ])('should refuse %s, which the site already uses', (slug) => {
            expect(getSlugError(slug)).toBe('page_slug_reserved');
        });
    });
});
