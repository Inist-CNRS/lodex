import { readFileSync } from 'fs';
import from from 'from';
// @ts-expect-error TS7016
import ezs from '@ezs/core';

// The calls kept for the debug mode are written out by one expression of the
// routine (which needs MongoDB and the rag services): only it is run here.
const debugExpression = (): string => {
    const lines = readFileSync(`${__dirname}/ai-search.ini`, 'utf8').split(
        '\n',
    );
    const line = lines.find(
        (current, index) =>
            lines[index - 1]?.trim() === 'path = debug' &&
            current.startsWith('value = '),
    );
    if (!line) {
        throw new Error('no expression writing the debug calls');
    }
    return line.replace(/^value = /, '');
};

const run = (script: string): Promise<{ debug?: unknown }[]> =>
    new Promise((resolve, reject) => {
        const output: { debug?: unknown }[] = [];
        from([{}])
            .pipe(ezs('delegate', { script }))
            .on('data', (data: { debug?: unknown }) => output.push(data))
            .on('end', () => resolve(output))
            .on('error', reject);
    });

describe('the debug calls of ai-search', () => {
    it('keeps each request and raw response, an error as its message', async () => {
        const [out] = await run(`
[env]
path = debug.rag.request
value = fix({ question: 'q' })

[env]
path = debug.rag.response
value = fix({ answer: 'a', answered: true })

[env]
path = debug.rerank.response
value = fix(_.attempt(() => { throw Object.assign(new Error('Bad Request'), { status: 400, responseText: 'oops' }) }))

[replace]
path = debug
value = ${debugExpression()}
`);
        expect(out.debug).toEqual({
            rag: {
                request: { question: 'q' },
                response: { answer: 'a', answered: true },
            },
            rerank: {
                response: {
                    error: 'Bad Request',
                    status: 400,
                    responseText: 'oops',
                },
            },
        });
    });
});
