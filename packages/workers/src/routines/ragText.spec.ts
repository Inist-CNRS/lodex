import { readFileSync } from 'fs';
import from from 'from';
// @ts-expect-error TS7016
import ezs from '@ezs/core';

// The text sent to the rerank and rag services is built by one `[assign]` of
// the routine. The whole routine needs MongoDB and the rag services: only that
// expression, read from the real file, is run here.
const textExpression = (file: string): string => {
    const lines = readFileSync(`${__dirname}/${file}`, 'utf8').split('\n');
    const line = lines.find(
        (current, index) =>
            lines[index - 1]?.trim() === 'path = text' &&
            /^value = .*(reduce|join\(''\)|toPairs)/.test(current),
    );
    if (!line) {
        throw new Error(`no expression building the text in ${file}`);
    }
    return line.replace(/^value = /, '');
};

type Output = { text?: string };

const runText = (script: string, input: object): Promise<Output[]> =>
    new Promise((resolve, reject) => {
        const output: Output[] = [];
        from([input])
            .pipe(ezs('delegate', { script }))
            .on('data', (data: Output) => output.push(data))
            .on('end', () => resolve(output))
            .on('error', reject);
    });

const aiSearchScript = (textFields: { name: string; label: string }[]) => `
[env]
path = textFields
value = fix(${JSON.stringify(textFields)})

[assign]
path = text
value = ${textExpression('ai-search.ini')}
`;

const script = (file: string) => `
[assign]
path = text
value = ${textExpression(file)}
`;

describe('the text sent to the rag', () => {
    it('ai-search: skips empty fields, even the first one', async () => {
        const [out] = await runText(
            aiSearchScript([
                { name: 'a', label: 'Titre' },
                { name: 'b', label: 'Résumé' },
                { name: 'c', label: 'Auteurs' },
                { name: 'd', label: 'Vide' },
                { name: 'e', label: 'Année' },
            ]),
            {
                metadata: {
                    a: null,
                    b: 'Un résumé',
                    c: ['X', 'Y'],
                    d: '',
                    e: 0,
                },
            },
        );
        expect(out.text).toBe(
            '# Résumé :\nUn résumé\n\n# Auteurs :\nX,Y\n\n# Année :\n0\n\n',
        );
    });

    it.each(['vsearch-precomputed.ini', 'vanswer-precomputed.ini'])(
        '%s: skips empty fields, even the first one',
        async (file) => {
            const [out] = await runText(script(file), {
                text: {
                    Titre: null,
                    Résumé: 'Un résumé',
                    Vide: '',
                    Liste: [],
                    Année: 0,
                },
            });
            expect(out.text).toBe('# Résumé :\nUn résumé\n\n# Année :\n0\n\n');
        },
    );

    it.each(['vsearch-precomputed.ini', 'vanswer-precomputed.ini'])(
        '%s: gives an empty text when every field is empty',
        async (file) => {
            const [out] = await runText(script(file), {
                text: { Titre: null, Vide: '' },
            });
            expect(out.text).toBe('');
        },
    );
});
