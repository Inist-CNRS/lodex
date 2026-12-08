import type { AiSearchDocument, AiSearchMessage } from '@lodex/common';
import { citedDocuments } from './citedDocuments';

const documents: AiSearchDocument[] = [
    { uri: 'uid:/aaa', title: 'Interruption volontaire de grossesse' },
    { uri: 'uid:/bbb', title: 'Les anneaux de Saturne' },
    { uri: 'uid:/ccc', title: 'Culture du blé' },
];

let id = 0;
const answer = (
    content: string,
    overrides: Partial<AiSearchMessage> = {},
): AiSearchMessage => ({
    id: `m${id++}`,
    role: 'assistant',
    content,
    status: 'done',
    documents,
    createdAt: '2026-12-08T10:00:00.000Z',
    ...overrides,
});

const urisOf = (cited: AiSearchDocument[]) => cited.map(({ uri }) => uri);

describe('citedDocuments', () => {
    it('lists the cited documents in reading order across answers', () => {
        expect(
            urisOf(
                citedDocuments([
                    answer('B [uid:/bbb]. A [uid:/aaa].'),
                    answer('C [uid:/ccc].'),
                ]),
            ),
        ).toEqual(['uid:/bbb', 'uid:/aaa', 'uid:/ccc']);
    });

    it('lists a document cited several times once, at its first citation', () => {
        expect(
            urisOf(
                citedDocuments([
                    answer('B [uid:/bbb].'),
                    answer('A [uid:/aaa]. B again [uid:/bbb].'),
                ]),
            ),
        ).toEqual(['uid:/bbb', 'uid:/aaa']);
    });

    it('includes every document of a grouped marker', () => {
        expect(
            urisOf(
                citedDocuments([answer('X [uid:/aaa, uid:/bbb] [uid:/ccc].')]),
            ),
        ).toEqual(['uid:/aaa', 'uid:/bbb', 'uid:/ccc']);
    });

    it('ignores retrieved documents that are not cited', () => {
        expect(
            urisOf(
                citedDocuments([
                    answer('A [uid:/aaa].', {
                        documents: documents.slice(0, 2),
                    }),
                ]),
            ),
        ).toEqual(['uid:/aaa']);
    });

    it('ignores unknown uris and markers in code', () => {
        expect(citedDocuments([answer('`[uid:/aaa]` and [uid:/zzz]')])).toEqual(
            [],
        );
    });

    it('ignores user, pending and error messages', () => {
        expect(
            citedDocuments([
                answer('[uid:/aaa]', { role: 'user' }),
                answer('[uid:/aaa]', { status: 'pending' }),
                answer('[uid:/aaa]', { status: 'error' }),
            ]),
        ).toEqual([]);
    });

    it('returns the document objects of the answers', () => {
        expect(citedDocuments([answer('B [uid:/bbb].')])).toEqual([
            documents[1],
        ]);
    });
});
