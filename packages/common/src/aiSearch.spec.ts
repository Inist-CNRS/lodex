import { getAiSearchPrecomputedName, isAiSearchAvailable } from './aiSearch';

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
