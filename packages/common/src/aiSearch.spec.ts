import {
    getAiSearchDescription,
    getAiSearchPrecomputedName,
    isAiSearchAvailable,
    isVectorPrecomputed,
} from './aiSearch';

describe('isAiSearchAvailable', () => {
    it.each([
        [undefined, false],
        [{ enabled: false, precomputedName: 'vectors' }, false],
        [{ enabled: true, precomputedName: null }, false],
        [{ enabled: true, precomputedName: '' }, false],
        [{ enabled: true, precomputedName: 'vectors' }, true],
    ])('%j is available: %s', (aiSearch, expected) => {
        expect(isAiSearchAvailable(aiSearch)).toBe(expected);
    });
});

describe('getAiSearchPrecomputedName', () => {
    it('returns the precomputed name only when the AI search is enabled', () => {
        expect(
            getAiSearchPrecomputedName({
                enabled: true,
                precomputedName: 'vectors',
            }),
        ).toBe('vectors');
        expect(
            getAiSearchPrecomputedName({
                enabled: false,
                precomputedName: 'vectors',
            }),
        ).toBeNull();
    });
});

describe('isVectorPrecomputed', () => {
    it.each([
        ['ezs:/precomputed/vectors', true],
        ['http://workers.lodex-net:31976/precomputed/vectors', true],
        ['http://workers:31976/precomputed/vectors?sid=lodex-a', true],
        ['http://workers:31976/precomputed/vectors-v2', false],
        ['https://data-computer.services.istex.fr/v1/lda', false],
        [undefined, false],
    ])('%s: %s', (webServiceUrl, expected) => {
        expect(isVectorPrecomputed({ webServiceUrl })).toBe(expected);
    });
});

describe('getAiSearchDescription', () => {
    it('keeps the trimmed texts', () => {
        expect(
            getAiSearchDescription({
                description: { fr: '  Bonjour  ', en: 'Hi' },
            }),
        ).toEqual({ fr: 'Bonjour', en: 'Hi' });
    });

    it('ignores blank and non-string texts', () => {
        expect(
            getAiSearchDescription({
                description: { fr: '   ', en: 42 },
            } as any),
        ).toBeNull();
        expect(
            getAiSearchDescription({ description: 'text' } as any),
        ).toBeNull();
        expect(getAiSearchDescription(undefined)).toBeNull();
        expect(
            getAiSearchDescription({ description: { fr: 'Texte', en: '' } }),
        ).toEqual({ fr: 'Texte' });
    });

    it('cuts a text to 500 characters', () => {
        expect(
            getAiSearchDescription({ description: { fr: 'a'.repeat(600) } })
                ?.fr,
        ).toHaveLength(500);
    });
});
