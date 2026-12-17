import type { AiSearchMessage } from '@lodex/common';
import { discussionToText, exportFileName } from './discussionToText';

const phrases: Record<string, string> = {
    ai_search_export_heading: 'Recherche IA — %{instance}',
    ai_search_export_date: 'Exporté le %{date}',
    ai_search_export_datetime: '%{date} à %{time}',
    ai_search_export_question: 'Question — %{date}',
    ai_search_export_answer: 'Réponse — %{date}',
    ai_search_export_pending: '(réponse en cours de rédaction)',
    ai_search_export_failed: '(pas de réponse : %{error})',
    ai_search_copied_sources: 'Sources :',
    ai_search_answer_error: 'La réponse n’a pas pu être produite.',
    ai_search_rate_limited: 'Trop de questions.',
};

const translate = (key: string, options: Record<string, unknown> = {}) =>
    (phrases[key] ?? key).replace(/%\{(\w+)\}/g, (_, name) =>
        String(options[name]),
    );

const documents = [
    { uri: 'uid:/aaa', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/bbb', title: 'Dynamique des satellites' },
];

// built in local time: the expected dates do not depend on the time zone
const at = (day: number, hour: number, minute: number) =>
    new Date(2026, 11, day, hour, minute).toISOString();

const question = (id: string, content: string, createdAt: string) =>
    ({ id, role: 'user', content, createdAt }) as AiSearchMessage;

const answer = (
    id: string,
    message: Partial<AiSearchMessage>,
    createdAt: string,
) =>
    ({
        id,
        role: 'assistant',
        content: '',
        status: 'done',
        documents,
        createdAt,
        ...message,
    }) as AiSearchMessage;

const options = {
    title: 'Les anneaux de Saturne',
    instanceName: 'Thèses.fr',
    instanceUrl: 'https://example.org/instance/theses/',
    exportedAt: new Date(2026, 11, 10, 11, 42),
    toHref: (pathname: string) =>
        `https://example.org/instance/theses${pathname}`,
    translate,
    locale: 'fr' as const,
};

const header = [
    'Les anneaux de Saturne',
    'Recherche IA — Thèses.fr',
    'https://example.org/instance/theses/',
    'Exporté le 10/12/2026 à 11:42',
].join('\n');

describe('discussionToText', () => {
    it('writes the header, each question and answer with its date, and the sources at the end', () => {
        const messages = [
            question(
                'q1',
                'Combien de thèses portent sur Saturne ?',
                at(9, 15, 2),
            ),
            answer('a1', { content: 'Douze [uid:/aaa].' }, at(9, 15, 2)),
            question('q2', 'Et sur ses satellites ?', at(9, 15, 5)),
            answer(
                'a2',
                { content: 'Deux [uid:/bbb], dont celle-ci [uid:/aaa].' },
                at(9, 15, 5),
            ),
        ];

        expect(discussionToText(messages, options)).toBe(
            [
                header,
                'Question — 09/12/2026 à 15:02\nCombien de thèses portent sur Saturne ?',
                'Réponse — 09/12/2026 à 15:02\nDouze [1].',
                'Question — 09/12/2026 à 15:05\nEt sur ses satellites ?',
                'Réponse — 09/12/2026 à 15:05\nDeux [2], dont celle-ci [1].',
                'Sources :\n[1] Les anneaux de Saturne — https://example.org/instance/theses/uid:/aaa\n[2] Dynamique des satellites — https://example.org/instance/theses/uid:/bbb',
            ].join('\n\n'),
        );
    });

    it('writes no sources section when nothing is cited', () => {
        const messages = [
            question('q1', 'Bonjour ?', at(9, 15, 2)),
            answer('a1', { content: 'Bonjour.' }, at(9, 15, 2)),
        ];

        expect(discussionToText(messages, options)).toBe(
            [
                header,
                'Question — 09/12/2026 à 15:02\nBonjour ?',
                'Réponse — 09/12/2026 à 15:02\nBonjour.',
            ].join('\n\n'),
        );
    });

    it('writes the pending placeholder for an answer being written', () => {
        const messages = [
            question('q1', 'Bonjour ?', at(9, 15, 2)),
            answer('a1', { status: 'pending' }, at(9, 15, 2)),
        ];

        expect(discussionToText(messages, options)).toMatch(
            /Réponse — 09\/12\/2026 à 15:02\n\(réponse en cours de rédaction\)$/,
        );
    });

    it('writes the failure with the translated error, the default one when none', () => {
        const messages = [
            question('q1', 'Un ?', at(9, 15, 2)),
            answer(
                'a1',
                { status: 'error', error: 'ai_search_rate_limited' },
                at(9, 15, 2),
            ),
            question('q2', 'Deux ?', at(9, 15, 3)),
            answer('a2', { status: 'error' }, at(9, 15, 3)),
        ];

        const text = discussionToText(messages, options);
        expect(text).toContain(
            'Réponse — 09/12/2026 à 15:02\n(pas de réponse : Trop de questions.)',
        );
        expect(text).toContain(
            'Réponse — 09/12/2026 à 15:03\n(pas de réponse : La réponse n’a pas pu être produite.)',
        );
    });
});

describe('exportFileName', () => {
    const date = new Date(2026, 11, 10, 11, 42);

    it('ends the discussion name with the date', () => {
        expect(exportFileName('Les anneaux de Saturne', date)).toBe(
            'Les anneaux de Saturne-2026-12-10.txt',
        );
    });

    it('replaces the characters a file system refuses', () => {
        expect(exportFileName('a/b: "c"?', date)).toBe(
            'a-b- -c---2026-12-10.txt',
        );
    });

    it('names an empty title "discussion"', () => {
        expect(exportFileName('  ...  ', date)).toBe(
            'discussion-2026-12-10.txt',
        );
    });

    it('caps the title at 100 characters', () => {
        expect(exportFileName('x'.repeat(300), date)).toBe(
            `${'x'.repeat(100)}-2026-12-10.txt`,
        );
    });

    it('never cuts an emoji in half', () => {
        expect(exportFileName('😀'.repeat(120), date)).toBe(
            `${'😀'.repeat(100)}-2026-12-10.txt`,
        );
    });
});
