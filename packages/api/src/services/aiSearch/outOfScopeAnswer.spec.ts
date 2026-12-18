import { getAiSearchSiteName, getOutOfScopeAnswer } from './outOfScopeAnswer';

describe('getAiSearchSiteName', () => {
    const themeVariables = { siteTitle: 'Titre a modifier' };

    it('uses the site title set in the theme', () => {
        expect(
            getAiSearchSiteName({
                themeVariables,
                tenantVariables: { siteTitle: ' Mon site ' },
                datasetTitle: 'Données',
                tenant: 't',
            }),
        ).toBe('Mon site');
    });

    it('uses the dataset title when the theme keeps its placeholder', () => {
        expect(
            getAiSearchSiteName({
                themeVariables,
                tenantVariables: { siteTitle: 'Titre a modifier' },
                datasetTitle: ' Données ',
                tenant: 't',
            }),
        ).toBe('Données');
    });

    it.each([[undefined], [''], ['  '], [['Données']]])(
        'uses the tenant when the dataset title is %p',
        (datasetTitle) => {
            expect(
                getAiSearchSiteName({
                    themeVariables,
                    tenantVariables: {},
                    datasetTitle,
                    tenant: 'mon-instance',
                }),
            ).toBe('mon-instance');
        },
    );
});

describe('getOutOfScopeAnswer', () => {
    it('writes the French sentence with the site name in bold', () => {
        expect(getOutOfScopeAnswer('fr', 'Mon site')).toBe(
            "Je n'ai trouvé aucune réponse dans les documents de ce site. Avez-vous une autre question pour laquelle je pourrai vous aider à trouver la réponse dans les documents du site **Mon site** ?",
        );
    });

    it('writes the English sentence with the site name in bold', () => {
        expect(getOutOfScopeAnswer('en', 'My site')).toBe(
            'I found no answer in the documents of this site. Do you have another question I could help you find the answer to in the documents of the site **My site**?',
        );
    });

    it('escapes the Markdown of the site name', () => {
        expect(getOutOfScopeAnswer('en', 'A*B_[c]$1`~\\')).toContain(
            '**A\\*B\\_&#91;c&#93;\\$1\\`\\~\\\\**',
        );
    });

    // the answers are rendered with linkify: a site name must not become a
    // link, nor an HTML entity a character
    it.each([
        ['Thèses.fr', '**Thèses\\.fr**'],
        ['A &copy; B', '**A \\&copy\\; B**'],
        ['x <https://a.example> y', '**x \\<https\\:\\/\\/a\\.example\\> y**'],
    ])('escapes the punctuation of the site name %p', (siteName, bold) => {
        expect(getOutOfScopeAnswer('en', siteName)).toContain(bold);
    });

    // \( … \) is an inline formula: parentheses stay as they are
    it('keeps the parentheses of the site name', () => {
        expect(getOutOfScopeAnswer('en', 'Corpus (2024)')).toContain(
            '**Corpus (2024)**',
        );
    });

    // \[ … \] is a display formula for the answer's math rule, which runs
    // before the Markdown escapes
    it('writes the brackets of the site name as entities, not as a formula', () => {
        expect(getOutOfScopeAnswer('en', 'Corpus [2024]')).toContain(
            '**Corpus &#91;2024&#93;**',
        );
    });
});
