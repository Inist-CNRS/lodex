import { Transform } from 'stream';
import config from 'config';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'.
import ezs from '@ezs/core';
import { mongoConnectionString } from '../mongoClient';
import {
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
    token: 'c78358535dd643e8873468d7d2173448',
};

describe('runAiSearchRoutine', () => {
    beforeEach(() => {
        (ezs as jest.Mock).mockReset();
    });

    it('returns the answer, the token and the documents of the routine', async () => {
        const written = mockWorkers({
            items: [
                {
                    answer: 'Jupiter est une géante gazeuse [uid:/aaa].',
                    token: 'c78358535dd643e8873468d7d2173448',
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
            token: 'c78358535dd643e8873468d7d2173448',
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
                token: 'c78358535dd643e8873468d7d2173448',
                maxSize: 10,
                connectionStringURI: mongoConnectionString('test'),
            }),
        ]);
    });

    it('sends an empty token on the first question', async () => {
        const written = mockWorkers({
            items: [{ answer: 'Bonjour', token: 'abc', documents: [] }],
        });

        await runAiSearchRoutine({ ...input, token: null });

        expect(written).toEqual([expect.objectContaining({ token: '' })]);
    });

    it('rejects when the routine returns nothing', async () => {
        mockWorkers({ items: [] });

        await expect(runAiSearchRoutine(input)).rejects.toThrow(
            'The ai-search routine returned no answer',
        );
    });

    it('rejects when the routine returns no answer text', async () => {
        mockWorkers({ items: [{ token: 'abc', documents: [] }] });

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

    it('waits for every service of the routine, embedding and rerank twice, plus a margin', () => {
        const timeout = (service: string) =>
            Number(config.get(`tdmservices.${service}.timeout`));
        const services =
            timeout('classificationSession') +
            timeout('reformulateSession') +
            2 * timeout('embedding') +
            2 * timeout('rerank') +
            timeout('ragSession');

        expect(getAiSearchRoutineTimeout()).toBe(services + 15000);
    });

    it('gives up before a pending answer is turned into an error', () => {
        expect(getAiSearchRoutineTimeout()).toBeLessThan(
            Number(config.get('aiSearch.pendingTimeoutMs')),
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
