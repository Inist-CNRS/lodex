import type { AiSearchMessage } from '@lodex/common';
import {
    EXTRACT_LENGTH,
    MAX_RESULTS,
    messageSearchText,
    searchEntries,
    searchWords,
    toSearchEntries,
    wordRanges,
} from './discussionSearch';

const user = (content: string, id = 'm1'): AiSearchMessage => ({
    id,
    role: 'user',
    content,
    createdAt: '',
});

const answer = (
    content: string,
    documents: AiSearchMessage['documents'] = [],
    id = 'm2',
): AiSearchMessage => ({
    id,
    role: 'assistant',
    status: 'done',
    content,
    documents,
    createdAt: '',
});

// one discussion `d1`, one message per text
const entries = (...messages: AiSearchMessage[]) =>
    toSearchEntries(
        [{ id: 'd1', title: 'Titre', createdAt: '' }],
        [{ discussionId: 'd1', messages }],
    );

const search = (query: string, ...messages: AiSearchMessage[]) =>
    searchEntries(entries(...messages), query);

describe('messageSearchText', () => {
    it('returns a question as written, whitespace collapsed', () => {
        expect(messageSearchText(user('Quelle est\n\nla  définition ?'))).toBe(
            'Quelle est la définition ?',
        );
    });

    it('returns null for a pending and an error answer', () => {
        expect(
            messageSearchText({ ...answer('x'), status: 'pending' }),
        ).toBeNull();
        expect(
            messageSearchText({ ...answer('x'), status: 'error' }),
        ).toBeNull();
    });

    it('drops the markdown marks of an answer', () => {
        expect(messageSearchText(answer('**L’IVG** est _légale_'))).toBe(
            'L’IVG est légale',
        );
    });

    it('drops the citation markers', () => {
        const text = messageSearchText(
            answer('Voir ceci [https://ex.org/r1].', [
                { uri: 'https://ex.org/r1', title: 'Rapport' },
            ]),
        ) as string;
        expect(text).toContain('Voir ceci');
        expect(text).not.toContain('ex.org');
        expect(text).not.toContain('Rapport');
    });

    it('keeps the text of a link, not its target', () => {
        const text = messageSearchText(
            answer('[le site](https://hidden.example)'),
        ) as string;
        expect(text).toContain('le site');
        expect(text).not.toContain('hidden');
    });

    it('leaves the formulas out', () => {
        expect(
            messageSearchText(answer('Soit $\\frac{a}{b}$ ici')),
        ).not.toContain('frac');
    });
});

describe('toSearchEntries', () => {
    it('skips unstored discussions, follows the stored order and takes the stored title', () => {
        const result = toSearchEntries(
            [
                { id: 'd2', title: 'Second', createdAt: '' },
                { id: 'd1', title: '', createdAt: '' },
            ],
            [
                {
                    discussionId: 'd1',
                    messages: [user('un', 'a'), answer('deux', [], 'b')],
                },
                { discussionId: 'gone', messages: [user('trois', 'c')] },
                { discussionId: 'd2', messages: [user('quatre', 'd')] },
            ],
        );
        expect(
            result.map(({ discussionId, messageId, title }) => [
                discussionId,
                messageId,
                title,
            ]),
        ).toEqual([
            ['d2', 'd', 'Second'],
            ['d1', 'a', ''],
            ['d1', 'b', ''],
        ]);
    });
});

describe('searchEntries', () => {
    it('needs at least two characters', () => {
        const all = entries(user('ab'));
        expect(searchEntries(all, '')).toBeNull();
        expect(searchEntries(all, ' ')).toBeNull();
        expect(searchEntries(all, 'a')).toBeNull();
        expect(searchEntries(all, 'ab')).not.toBeNull();
    });

    it('ignores case and accents, both ways', () => {
        const first = search('ELEVE', user('Un élève'));
        expect(first?.results).toHaveLength(1);
        expect(first?.results[0].extract).toContainEqual({
            text: 'élève',
            match: true,
        });
        const second = search('élève', user('Un Eleve'));
        expect(second?.results[0].extract).toContainEqual({
            text: 'Eleve',
            match: true,
        });
    });

    it('matches the start of a word', () => {
        expect(
            search('ivg', user("le nombre d'IVG pratiquées"))?.results,
        ).toHaveLength(1);
    });

    it('requires every word, in any order', () => {
        const message = user("le nombre d'IVG pratiquées");
        expect(search('pratiquées ivg', message)?.results).toHaveLength(1);
        expect(search('ivg pomme', message)?.results).toHaveLength(0);
    });

    it('bolds every occurrence of every word', () => {
        const found = search('ab cd', user('ab x cd y ab'));
        expect(found?.results[0].extract).toEqual([
            { text: 'ab', match: true },
            { text: ' x ', match: false },
            { text: 'cd', match: true },
            { text: ' y ', match: false },
            { text: 'ab', match: true },
        ]);
    });

    it('treats regex characters literally', () => {
        expect(search('c++', user('du c++ ici'))?.results).toHaveLength(1);
        expect(search('(a', user('x (a) y'))?.results).toHaveLength(1);
        expect(search('.*', user('abc'))?.results).toHaveLength(0);
    });

    it('never matches inside a citation uri', () => {
        const found = search(
            'secret',
            answer('Voir [https://ex.org/ivg-secret].', [
                { uri: 'https://ex.org/ivg-secret', title: 'T' },
            ]),
        );
        expect(found?.results).toHaveLength(0);
    });

    it('cuts the extract around the first match', () => {
        const text = `${'a'.repeat(200)}needle${'b'.repeat(94)}`;
        const [result] = search('needle', user(text))!.results;
        const joined = result.extract.map((part) => part.text).join('');
        expect(joined.length).toBeLessThanOrEqual(EXTRACT_LENGTH);
        expect(result.cutStart).toBe(true);
        expect(result.cutEnd).toBe(true);
        expect(result.extract).toContainEqual({
            text: 'needle',
            match: true,
        });
    });

    it('does not cut a short text', () => {
        const [result] = search('needle', user('a short needle here'))!.results;
        expect(result.cutStart).toBe(false);
        expect(result.cutEnd).toBe(false);
    });

    it('returns at most MAX_RESULTS results', () => {
        const many = (count: number) =>
            Array.from({ length: count }, (_, i) => user('hit', `m${i}`));
        expect(search('hit', ...many(MAX_RESULTS + 1))).toMatchObject({
            hasMore: true,
        });
        const exact = search('hit', ...many(MAX_RESULTS))!;
        expect(exact.hasMore).toBe(false);
        expect(exact.results).toHaveLength(MAX_RESULTS);
        expect(search('hit', ...many(MAX_RESULTS + 1))!.results).toHaveLength(
            MAX_RESULTS,
        );
    });

    it('finds nothing to search in a query made only of marks', () => {
        const all = entries(user('a ^^ b'));
        expect(searchEntries(all, '^^')).toBeNull();
        expect(searchEntries(all, '``')).toBeNull();
        expect(searchEntries(all, '¨¨')).toBeNull();
    });

    it('merges overlapping words into one bold part', () => {
        const found = search('ab bc', user('abc'));
        expect(found?.results[0].extract).toEqual([
            { text: 'abc', match: true },
        ]);
    });

    it('maps the bold back to the original characters when a fold changes the length', () => {
        // the Hangul syllable decomposes into three jamo
        const hangul = search('한글', user('a 한글 b'));
        expect(hangul?.results[0].extract).toEqual([
            { text: 'a ', match: false },
            { text: '한글', match: true },
            { text: ' b', match: false },
        ]);
        const dotted = search('is', user('İstanbul'));
        expect(dotted?.results[0].extract[0]).toEqual({
            text: 'İs',
            match: true,
        });
    });

    it('folds a capital sigma the same way wherever it stands in a word', () => {
        // lowercased with its word, a final Σ would become ς, not σ
        const found = search('οδοσ', user('ΟΔΟΣ ΟΔΟΣ'));
        expect(found?.results[0].extract).toEqual([
            { text: 'ΟΔΟΣ', match: true },
            { text: ' ', match: false },
            { text: 'ΟΔΟΣ', match: true },
        ]);
    });

    it('finds an accented word next to an emoji with its variation selector', () => {
        const found = search('eleve', user('⚠️ Élève ✔️'));
        expect(found?.results[0].extract).toEqual([
            { text: '⚠️ ', match: false },
            { text: 'Élève', match: true },
            { text: ' ✔️', match: false },
        ]);
    });

    it('finds a word written with combining marks', () => {
        // e + acute + dot below, not in canonical order
        const found = search('ete', user("l'e\u0301\u0323te\u0301s"));
        expect(found?.results[0].extract).toEqual([
            { text: "l'", match: false },
            { text: 'e\u0301\u0323te', match: true },
            // a mark folds to nothing: the bold stops before it
            { text: '\u0301s', match: false },
        ]);
    });

    it('never cuts a surrogate pair at the edge of the extract', () => {
        const lone =
            /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;
        // the window starts at 63 and ends at 143: an emoji straddles each edge
        const text = `${'a'.repeat(62)}😀${'a'.repeat(36)}needle${'b'.repeat(36)}😀${'c'.repeat(40)}`;
        const [result] = search('needle', user(text))!.results;
        const joined = result.extract.map((part) => part.text).join('');
        expect(joined).toContain('needle');
        expect(joined).not.toMatch(lone);
        expect(joined.length).toBeLessThanOrEqual(EXTRACT_LENGTH);
    });
});

describe('searchWords', () => {
    it('gives the folded words of the query', () => {
        expect(searchWords('  Élève   IVG ')).toEqual(['eleve', 'ivg']);
    });

    it('gives none for a query too short or made only of marks', () => {
        expect(searchWords('a')).toEqual([]);
        expect(searchWords('^^')).toEqual([]);
    });
});

describe('wordRanges', () => {
    it('finds the words in any text, whatever their case and accents', () => {
        const text = 'Les élèves et un ÉLÈVE';
        expect(
            wordRanges(text, ['eleve']).map(({ start, end }) =>
                text.slice(start, end),
            ),
        ).toEqual(['élève', 'ÉLÈVE']);
    });

    it('finds nothing in a text without the words', () => {
        expect(wordRanges('Saturn', ['pluto'])).toEqual([]);
    });
});
