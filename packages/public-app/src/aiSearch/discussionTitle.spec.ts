import {
    DEFAULT_TITLE_LENGTH,
    MAX_TITLE_LENGTH,
    discussionTitle,
    normalizeTitle,
} from './discussionTitle';

describe('discussionTitle', () => {
    it('collapses the whitespace of a short question', () => {
        expect(
            discussionTitle('  Quelle est   la recette\nde la tarte ? '),
        ).toBe('Quelle est la recette de la tarte ?');
    });

    it('keeps the first 60 characters when they end a word', () => {
        expect(
            discussionTitle(
                'Combien y a-t-il d’IVG par an dans les départements français depuis 1975 ?',
            ),
        ).toBe('Combien y a-t-il d’IVG par an dans les départements français');
    });

    it('never cuts a word in two', () => {
        expect(
            discussionTitle(
                'Pourquoi la loi Veil sur l’interruption volontaire de grossesse a-t-elle été votée ?',
            ),
        ).toBe('Pourquoi la loi Veil sur l’interruption volontaire de');
    });

    it('cuts a single word longer than the title', () => {
        expect(discussionTitle('x'.repeat(80))).toBe(
            'x'.repeat(DEFAULT_TITLE_LENGTH),
        );
    });
});

describe('normalizeTitle', () => {
    it('trims the name', () => {
        expect(normalizeTitle('  Tarte aux pommes ')).toBe('Tarte aux pommes');
    });

    it('returns null for a blank name', () => {
        expect(normalizeTitle('   ')).toBeNull();
    });

    it('cuts a name longer than 100 characters', () => {
        expect(normalizeTitle(` ${'a'.repeat(120)} `)).toBe(
            'a'.repeat(MAX_TITLE_LENGTH),
        );
    });
});
