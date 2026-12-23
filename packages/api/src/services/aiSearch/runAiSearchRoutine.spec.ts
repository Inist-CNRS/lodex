import { Transform } from 'stream';
import config from 'config';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'.
import ezs from '@ezs/core';
import { mongoConnectionString } from '../mongoClient';
import {
    getAiSearchPendingTimeout,
    getAiSearchRoutineTimeout,
    runAiSearchRoutine,
} from './runAiSearchRoutine';

// The workers server is never reached: URLConnect is replaced by a stream
// that answers what each test asks for.
jest.mock('@ezs/core', () => ({ __esModule: true, default: jest.fn() }));

type Answer = { items?: unknown[]; error?: Error; never?: boolean };

const mockWorkers = (answer: Answer) => {
    const written: unknown[] = [];
    (ezs as jest.Mock).mockImplementation(
        () =>
            new Transform({
                objectMode: true,
                transform(chunk, _encoding, callback) {
                    written.push(chunk);
                    callback();
                },
                flush(callback) {
                    if (answer.never) {
                        return;
                    }
                    if (answer.error) {
                        return callback(answer.error);
                    }
                    (answer.items || []).forEach((item) => this.push(item));
                    callback();
                },
            }),
    );
    return written;
};

const input = {
    tenant: 'test',
    precomputedName: 'vectors',
    question: 'Quelles sont les caractéristiques de Jupiter ?',
    history: [
        { role: 'user' as const, content: 'Et Saturne ?' },
        { role: 'assistant' as const, content: 'Une géante gazeuse.' },
    ],
    textFields: [{ name: 'B2m1', label: 'Résumé' }],
};

describe('runAiSearchRoutine', () => {
    beforeEach(() => {
        (ezs as jest.Mock).mockReset();
    });

    it('returns the answer and the documents of the routine', async () => {
        const written = mockWorkers({
            items: [
                {
                    answer: 'Jupiter est une géante gazeuse [uid:/aaa].',
                    documents: [
                        {
                            uri: 'uid:/aaa',
                            title: 'Jupiter, géante gazeuse',
                            ref: 'uid:/aaa',
                        },
                        { uri: 'uid:/bbb', title: null, ref: 'uid:/bbb' },
                    ],
                },
            ],
        });

        const result = await runAiSearchRoutine(input);

        expect(result).toEqual({
            answer: 'Jupiter est une géante gazeuse [uid:/aaa].',
            answered: true,
            documents: [
                {
                    uri: 'uid:/aaa',
                    title: 'Jupiter, géante gazeuse',
                    ref: 'uid:/aaa',
                },
                { uri: 'uid:/bbb', title: null, ref: 'uid:/bbb' },
            ],
        });
        expect(ezs).toHaveBeenCalledWith(
            'URLConnect',
            expect.objectContaining({
                url: `${config.get('ezs.url')}/routines/ai-search`,
                json: true,
                encoder: 'pack',
                timeout: getAiSearchRoutineTimeout(),
            }),
        );
        expect(written).toEqual([
            expect.objectContaining({
                tenant: 'test',
                precomputedName: 'vectors',
                question: 'Quelles sont les caractéristiques de Jupiter ?',
                history: input.history,
                textFields: input.textFields,
                maxSize: 10,
                connectionStringURI: mongoConnectionString('test'),
            }),
        ]);
    });

    it('sends an empty history on the first question', async () => {
        const written = mockWorkers({
            items: [{ answer: 'Bonjour', documents: [] }],
        });

        await runAiSearchRoutine({ ...input, history: [] });

        expect(written).toEqual([expect.objectContaining({ history: [] })]);
    });

    it('appends the follow-up of the rag to the answer, after a blank line', async () => {
        mockWorkers({
            items: [
                {
                    answer: 'Jupiter est une géante gazeuse [uid:/aaa].',
                    followup:
                        '  Souhaitez-vous en savoir plus sur son atmosphère ?\n',
                    documents: [],
                },
            ],
        });

        await expect(runAiSearchRoutine(input)).resolves.toEqual({
            answer: 'Jupiter est une géante gazeuse [uid:/aaa].\n\nSouhaitez-vous en savoir plus sur son atmosphère ?',
            answered: true,
            documents: [],
        });
    });

    it.each([
        ['missing', undefined],
        ['empty', ' \n '],
        ['not a string', { text: 'Et ensuite ?' }],
    ])(
        'keeps the answer alone when the follow-up is %s',
        async (_, followup) => {
            mockWorkers({
                items: [{ answer: 'Bonjour', followup, documents: [] }],
            });

            await expect(runAiSearchRoutine(input)).resolves.toEqual({
                answer: 'Bonjour',
                answered: true,
                documents: [],
            });
        },
    );

    it('says the rag did not answer, with its follow-up apart', async () => {
        mockWorkers({
            items: [
                {
                    answer: 'Les documents fournis ne permettent pas de répondre.',
                    answered: false,
                    followup: 'Pouvez-vous reformuler votre question ?',
                    documents: [
                        { uri: 'uid:/aaa', title: 'A', ref: 'uid:/aaa#0' },
                    ],
                },
            ],
        });

        await expect(runAiSearchRoutine(input)).resolves.toEqual({
            answer: 'Les documents fournis ne permettent pas de répondre.',
            answered: false,
            followup: 'Pouvez-vous reformuler votre question ?',
            documents: [{ uri: 'uid:/aaa', title: 'A', ref: 'uid:/aaa#0' }],
        });
    });

    it.each([
        ['missing', undefined],
        ['true', true],
        ['not a boolean', 'false'],
    ])(
        'counts the answer as answered when the flag is %s',
        async (_, answered) => {
            mockWorkers({
                items: [
                    {
                        answer: 'Bonjour',
                        answered,
                        followup: 'Et ensuite ?',
                        documents: [],
                    },
                ],
            });

            await expect(runAiSearchRoutine(input)).resolves.toEqual({
                answer: 'Bonjour\n\nEt ensuite ?',
                answered: true,
                documents: [],
            });
        },
    );

    // the rag strips its "no answer" tag: an LLM that only wrote the tag
    // leaves an empty answer, which the out-of-scope answer replaces
    it('accepts an empty answer when the rag did not answer', async () => {
        mockWorkers({
            items: [
                {
                    answer: '',
                    answered: false,
                    followup: 'Pouvez-vous reformuler votre question ?',
                    documents: [],
                },
            ],
        });

        await expect(runAiSearchRoutine(input)).resolves.toEqual({
            answer: '',
            answered: false,
            followup: 'Pouvez-vous reformuler votre question ?',
            documents: [],
        });
    });

    it('rejects an empty answer without the flag of the rag', async () => {
        mockWorkers({ items: [{ answer: ' ', documents: [] }] });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects the answer "Error" of a failed LLM call', async () => {
        mockWorkers({
            items: [{ answer: 'Error', answered: false, documents: [] }],
        });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects an empty answer, even with a follow-up', async () => {
        mockWorkers({
            items: [
                {
                    answer: ' ',
                    followup: 'Pouvez-vous préciser votre question ?',
                    documents: [],
                },
            ],
        });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects when the routine returns nothing', async () => {
        mockWorkers({ items: [] });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects when the routine returns no answer text', async () => {
        mockWorkers({ items: [{ documents: [] }] });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects when the routine fails', async () => {
        mockWorkers({ error: new Error('Service Unavailable') });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'Service Unavailable',
        );
    });

    it('waits for every service of the routine, all but rag twice, plus a margin', () => {
        const timeout = (service: string) =>
            Number(config.get(`tdmservices.${service}.timeout`));
        const services =
            2 * timeout('aiSearch.reformulate') +
            2 * timeout('aiSearch.embedding') +
            2 * timeout('embedding') +
            2 * timeout('aiSearch.rerank') +
            timeout('aiSearch.rag');

        expect(getAiSearchRoutineTimeout()).toBe(services + 15000);
    });

    it('gives up a minute before a pending answer is turned into an error', () => {
        expect(getAiSearchPendingTimeout()).toBe(
            getAiSearchRoutineTimeout() + 60000,
        );
    });

    it('rejects when the routine does not answer in time', async () => {
        jest.useFakeTimers();
        try {
            mockWorkers({ never: true });

            const promise = runAiSearchRoutine(input);
            const assertion = expect(promise).rejects.toThrow(
                'The ai-search routine timed out',
            );
            await jest.advanceTimersByTimeAsync(getAiSearchRoutineTimeout());
            await assertion;
        } finally {
            jest.useRealTimers();
        }
    });
});
