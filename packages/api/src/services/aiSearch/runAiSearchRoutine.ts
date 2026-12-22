import { PassThrough } from 'stream';
import config from 'config';
// @ts-expect-error TS(2792): Cannot find module '@ezs/core'.
import ezs from '@ezs/core';
import { cleanHost, type AiSearchDocument } from '@lodex/common';
import { mongoConnectionString } from '../mongoClient';
import type { RagTurn } from './ragHistory';
import type { AiSearchTextField } from './aiSearchTextFields';

export type AiSearchRoutineInput = {
    tenant: string;
    precomputedName: string;
    question: string;
    // the earlier turns of the discussion, sent to the RAG services
    history: RagTurn[];
    // the fields whose values make the text of each document sent to the
    // rerank and rag services, with their headings
    textFields: AiSearchTextField[];
};

export type AiSearchRoutineResult = {
    answer: string;
    documents: AiSearchDocument[];
    // false when the rag could not answer from the documents
    answered: boolean;
};

const ROUTINE_NAME = 'ai-search';
const MAX_DOCUMENTS = 10;
// the services called one after the other by the routine, with the number of
// calls each may take (ai-search.ini: every service but rag is retried once,
// embedding is the fallback of aiSearch.embedding)
const SERVICES: [string, number][] = [
    ['aiSearch.reformulate', 2],
    ['aiSearch.embedding', 2],
    ['embedding', 2],
    ['aiSearch.rerank', 2],
    ['aiSearch.rag', 1],
];

const baseURL: string = config.has('baseURL')
    ? config.get('baseURL')
    : `http://localhost:${config.get('port')}`;

// on top of the services: the workers server, MongoDB, the vector search and
// the delay before a retry
const TIMEOUT_MARGIN = 15000;

export const getAiSearchRoutineTimeout = () =>
    SERVICES.reduce(
        (total, [service, calls]) =>
            total +
            calls * Number(config.get(`tdmservices.${service}.timeout`)),
        TIMEOUT_MARGIN,
    );

// on top of the routine: storing the answer, and a process restarted meanwhile
const PENDING_MARGIN = 60000;

// a pending answer older than this is turned into an error: derived from the
// routine timeout, so an answer still running is never thrown away, whatever
// the timeouts of the services
export const getAiSearchPendingTimeout = () =>
    getAiSearchRoutineTimeout() + PENDING_MARGIN;

// a title of a document: the first value of a list, null when empty
export const toTitle = (title: unknown): string | null => {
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

type RoutineItem = {
    answer?: unknown;
    answered?: unknown;
    documents?: unknown;
    followup?: unknown;
};

// what the rag answers when its call to the LLM failed (with answered: false)
const LLM_ERROR = 'Error';

const toResult = (item: unknown): AiSearchRoutineResult => {
    const { answer, answered, documents, followup } = (item ||
        {}) as RoutineItem;
    // only an explicit false: a rag without the flag answers as before
    const isAnswered = answered !== false;
    if (
        item instanceof Error ||
        typeof answer !== 'string' ||
        answer.trim() === LLM_ERROR ||
        // the out-of-scope answer replaces an empty one: the rag strips its
        // "no answer" tag, which may be all the LLM wrote
        (isAnswered && answer.trim() === '')
    ) {
        throw new Error(`The ${ROUTINE_NAME} routine returned no answer`);
    }
    // the sentence inviting the visitor to go on, written by the rag in the
    // language of the question: part of the answer, so that the history sent
    // with the next question holds it and a "yes" answers it. Without an
    // answer, it asks to rephrase: the out-of-scope answer replacing this one
    // asks its own question
    const followupText =
        isAnswered && typeof followup === 'string' ? followup.trim() : '';
    return {
        answer: followupText ? `${answer}\n\n${followupText}` : answer,
        answered: isAnswered,
        documents: toDocuments(documents),
    };
};

/**
 * Runs the ai-search routine of the workers server: one question of a
 * discussion, sent to the RAG services with the earlier turns.
 */
export const runAiSearchRoutine = ({
    tenant,
    precomputedName,
    question,
    history,
    textFields,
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
                // the routine retries the services itself: a retry here would
                // run the whole pipeline again, past getAiSearchRoutineTimeout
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
                history,
                textFields,
                maxSize: MAX_DOCUMENTS,
            });
            input.end();
        } catch (error) {
            clearTimeout(timer);
            reject(error);
        }
    });
