import { PassThrough } from 'stream';
import config from 'config';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'.
import ezs from '@ezs/core';
import { cleanHost, type AiSearchDocument } from '@lodex/common';
import { mongoConnectionString } from '../mongoClient';

export type AiSearchRoutineInput = {
    tenant: string;
    precomputedName: string;
    question: string;
    token: string | null;
};

export type AiSearchRoutineResult = {
    answer: string;
    token: string | null;
    documents: AiSearchDocument[];
};

const ROUTINE_NAME = 'ai-search';
const MAX_DOCUMENTS = 10;
// the services called one after the other by the routine, with the number of
// calls each may take (ai-search.ini: embedding and rerank are retried once,
// the session services are never retried)
const SERVICES: [string, number][] = [
    ['classificationSession', 1],
    ['reformulateSession', 1],
    ['embedding', 2],
    ['rerank', 2],
    ['ragSession', 1],
];

const baseURL: string = config.has('baseURL')
    ? config.get('baseURL')
    : `http://localhost:${config.get('port')}`;

// on top of the services: the workers server, MongoDB, the vector search and
// the delay before a retry
const TIMEOUT_MARGIN = 15000;

// must stay below aiSearch.pendingTimeoutMs: an answer still running must not
// be turned into an error
export const getAiSearchRoutineTimeout = () =>
    SERVICES.reduce(
        (total, [service, calls]) =>
            total +
            calls * Number(config.get(`tdmservices.${service}.timeout`)),
        TIMEOUT_MARGIN,
    );

const toTitle = (title: unknown): string | null => {
    const value = Array.isArray(title) ? title[0] : title;
    return typeof value === 'string' && value.trim() !== '' ? value : null;
};

const toDocuments = (documents: unknown): AiSearchDocument[] =>
    (Array.isArray(documents) ? documents : [])
        .filter((document) => typeof document?.uri === 'string')
        .map(({ uri, title, ref }) => ({
            uri,
            title: toTitle(title),
            ...(typeof ref === 'string' ? { ref } : {}),
        }));

type RoutineItem = { answer?: unknown; token?: unknown; documents?: unknown };

const toResult = (item: unknown): AiSearchRoutineResult => {
    const { answer, token, documents } = (item || {}) as RoutineItem;
    if (
        item instanceof Error ||
        typeof answer !== 'string' ||
        answer.trim() === ''
    ) {
        throw new Error(`The ${ROUTINE_NAME} routine returned no answer`);
    }
    return {
        answer,
        token: typeof token === 'string' && token !== '' ? token : null,
        documents: toDocuments(documents),
    };
};

/**
 * Runs the ai-search routine of the workers server: one question of a
 * discussion, sent to the RAG services with the token of the discussion.
 */
export const runAiSearchRoutine = ({
    tenant,
    precomputedName,
    question,
    token,
}: AiSearchRoutineInput): Promise<AiSearchRoutineResult> =>
    new Promise((resolve, reject) => {
        const timeout = getAiSearchRoutineTimeout();
        const input = new PassThrough({ objectMode: true });
        const items: unknown[] = [];
        const output = input.pipe(
            ezs('URLConnect', {
                url: `${config.get('ezs.url')}/routines/${ROUTINE_NAME}`,
                json: true,
                // the workers routines read packed objects (worker.ini)
                encoder: 'pack',
                timeout,
                // a retry would send the question to the RAG session twice
                retries: 0,
            }),
        );

        // URLConnect has its own timeout: this one also covers a stalled stream
        const timer = setTimeout(() => {
            input.destroy();
            output.destroy(new Error(`The ${ROUTINE_NAME} routine timed out`));
        }, timeout);

        output
            .on('data', (item: unknown) => items.push(item))
            .on('error', (error: Error) => {
                clearTimeout(timer);
                reject(error);
            })
            .on('end', () => {
                clearTimeout(timer);
                try {
                    resolve(toResult(items[0]));
                } catch (error) {
                    reject(error);
                }
            });

        try {
            input.write({
                tenant,
                connectionStringURI: mongoConnectionString(tenant),
                host: cleanHost(baseURL),
                maxTimeMS: config.get('mongo.maxTimeMS'),
                precomputedName,
                question,
                token: token || '',
                maxSize: MAX_DOCUMENTS,
            });
            input.end();
        } catch (error) {
            clearTimeout(timer);
            reject(error);
        }
    });
