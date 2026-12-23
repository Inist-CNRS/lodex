import { MongoClient } from 'mongodb';
import { AI_SEARCH_MAX_DISCUSSION_IDS, Overview } from '@lodex/common';
import createAiSearchDiscussionModel, {
    type AiSearchDiscussionRepository,
} from '../../models/aiSearchDiscussion';
import { checkAiSearchRateLimit } from '../../services/aiSearch/rateLimit';
import {
    getAiSearchPendingTimeout,
    runAiSearchRoutine,
} from '../../services/aiSearch/runAiSearchRoutine';
import getLogger from '../../services/logger';
import {
    deleteDiscussion,
    getConfig,
    getDiscussion,
    postDiscussions,
    postMessage,
    processQuestion,
} from './aiSearch';
import { getOutOfScopeAnswer } from '../../services/aiSearch/outOfScopeAnswer';
import { verifyReCaptchaToken } from './recaptcha';

jest.mock('../../services/aiSearch/runAiSearchRoutine', () => ({
    ...jest.requireActual('../../services/aiSearch/runAiSearchRoutine'),
    runAiSearchRoutine: jest.fn(),
}));

jest.mock('../../services/aiSearch/outOfScopeAnswer', () => {
    const actual = jest.requireActual(
        '../../services/aiSearch/outOfScopeAnswer',
    );
    return {
        ...actual,
        getOutOfScopeAnswer: jest.fn(actual.getOutOfScopeAnswer),
    };
});

jest.mock('../../services/aiSearch/rateLimit', () => ({
    checkAiSearchRateLimit: jest.fn(),
    getAiSearchRedis: jest.fn(() => ({})),
}));

jest.mock('./recaptcha', () => ({
    verifyReCaptchaToken: jest.fn(),
}));

jest.mock('../../services/logger', () => {
    const logger = { error: jest.fn(), info: jest.fn(), warn: jest.fn() };
    return { __esModule: true, default: jest.fn(() => logger) };
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const never = () => new Promise<never>(() => {});

describe('aiSearch controller', () => {
    const connectionStringURI = process.env.MONGODB_URI_FOR_TESTS as string;
    let connection: any;
    let db: any;
    let repository: AiSearchDiscussionRepository;

    const RESUME_FIELD = {
        name: 'B2m1',
        label: 'Résumé',
        display: true,
        scope: 'document',
        transformers: [{ operation: 'COLUMN' }],
    };
    const TEXT_FIELDS = [{ name: 'B2m1', label: 'Résumé' }];
    const DATASET_TITLE_FIELD = {
        name: 'title',
        label: 'Titre',
        scope: 'dataset',
        overview: Overview.DATASET_TITLE,
    };

    const createContext = ({
        body = {},
        aiSearch = { enabled: true, precomputedName: 'vectors' },
        antispamFilter = { active: false },
        findFields = async () => [RESUME_FIELD, DATASET_TITLE_FIELD],
        publishedResources = [],
        acceptsLanguages = () => 'fr',
        datasetTitle = 'Mon corpus',
    }: {
        body?: any;
        aiSearch?: any;
        antispamFilter?: any;
        findFields?: () => Promise<object[]>;
        publishedResources?: any[];
        acceptsLanguages?: () => string | false;
        datasetTitle?: unknown;
    } = {}) => {
        const headers: Record<string, string> = {};
        return {
            tenant: 'test',
            ip: '1.2.3.4',
            request: { body },
            configTenant: { aiSearch, antispamFilter, front: { theme: {} } },
            acceptsLanguages,
            aiSearchDiscussion: repository,
            field: {
                findAll: findFields,
            },
            publishedCharacteristic: {
                findLastVersion: async () => ({ title: datasetTitle }),
            },
            publishedDataset: {
                findManyByUris: async (uris: string[]) =>
                    publishedResources.filter(({ uri }) => uris.includes(uri)),
            },
            headers,
            set(name: string, value: string) {
                headers[name] = value;
            },
            status: 404,
            body: undefined as any,
        };
    };

    const waitForAnswer = async (discussionId: string) => {
        for (let i = 0; i < 100; i += 1) {
            const discussion = await repository.findById(discussionId);
            const last = discussion?.messages.at(-1);
            if (last && last.status !== 'pending') {
                return discussion;
            }
            await new Promise((resolve) => setTimeout(resolve, 10));
        }
        throw new Error('The answer never came');
    };

    beforeAll(async () => {
        connection = await MongoClient.connect(connectionStringURI);
        db = connection.db();
        repository = await createAiSearchDiscussionModel(db);
    });

    afterAll(async () => {
        await db.dropDatabase();
        await connection.close();
    });

    beforeEach(async () => {
        await db.collection('aiSearchDiscussion').deleteMany({});
        jest.clearAllMocks();
        jest.mocked(runAiSearchRoutine).mockImplementation(never);
        jest.mocked(checkAiSearchRateLimit).mockResolvedValue({
            allowed: true,
        });
        jest.mocked(verifyReCaptchaToken).mockResolvedValue({
            success: true,
            score: 1,
        });
    });

    describe('postMessage', () => {
        it('refuses a question when the AI search is disabled', async () => {
            for (const aiSearch of [
                { enabled: false, precomputedName: 'vectors' },
                { enabled: true, precomputedName: null },
            ]) {
                const ctx = createContext({
                    body: { question: 'Hello?' },
                    aiSearch,
                });
                await postMessage(ctx);
                expect(ctx.status).toBe(400);
                expect(ctx.body).toEqual({ error: 'ai_search_disabled' });
            }
            expect(
                await db.collection('aiSearchDiscussion').countDocuments(),
            ).toBe(0);
        });

        it('refuses an empty or too long question', async () => {
            for (const question of ['   ', 'a'.repeat(2001), 42, undefined]) {
                const ctx = createContext({ body: { question } });
                await postMessage(ctx);
                expect(ctx.status).toBe(400);
                expect(ctx.body).toEqual({
                    error: 'ai_search_invalid_question',
                });
            }
            expect(checkAiSearchRateLimit).not.toHaveBeenCalled();
            expect(
                await db.collection('aiSearchDiscussion').countDocuments(),
            ).toBe(0);
        });

        it('creates a discussion and returns a pending answer', async () => {
            const ctx = createContext({ body: { question: '  Hello?  ' } });
            await postMessage(ctx);

            expect(ctx.status).toBe(202);
            expect(ctx.body).toEqual({
                discussionId: expect.stringMatching(UUID),
                messages: [
                    expect.objectContaining({
                        role: 'user',
                        content: 'Hello?',
                    }),
                    expect.objectContaining({
                        role: 'assistant',
                        content: '',
                        status: 'pending',
                    }),
                ],
            });
            const discussion = await repository.findById(ctx.body.discussionId);
            expect(discussion?.messages).toEqual(ctx.body.messages);
            expect(checkAiSearchRateLimit).toHaveBeenCalledWith(
                expect.anything(),
                'test',
                '1.2.3.4',
            );
            expect(runAiSearchRoutine).toHaveBeenCalledWith({
                tenant: 'test',
                precomputedName: 'vectors',
                question: 'Hello?',
                history: [],
                textFields: TEXT_FIELDS,
                debug: false,
            });
        });

        it('keeps the calls to the web services for an admin only', async () => {
            for (const [isAdmin, expected] of [
                [false, false],
                [true, true],
            ]) {
                const ctx = {
                    ...createContext({
                        body: { question: 'Hello?', debug: true },
                    }),
                    state: { isAdmin },
                };
                await postMessage(ctx);
                expect(ctx.status).toBe(202);
                expect(runAiSearchRoutine).toHaveBeenLastCalledWith(
                    expect.objectContaining({ debug: expected }),
                );
            }
        });

        // the exact sentences are checked in outOfScopeAnswer.spec.ts
        it.each<[string, unknown, string | false, RegExp]>([
            ['the browser', undefined, 'fr', /^Je n'ai trouvé/],
            ['the site, over the browser', 'en', 'fr', /^I found/],
            [
                'the browser, for a site language "de"',
                'de',
                'fr',
                /^Je n'ai trouvé/,
            ],
            [
                'the browser, for a site language 42',
                42,
                'fr',
                /^Je n'ai trouvé/,
            ],
            [
                'English, for another browser language',
                undefined,
                false,
                /^I found/,
            ],
        ])(
            'answers an out-of-scope question in the language of %s, with the site name',
            async (_, locale, browserLanguage, sentence) => {
                jest.mocked(runAiSearchRoutine).mockResolvedValue({
                    answer: 'Non',
                    answered: false,
                    documents: [],
                });
                const ctx = createContext({
                    body: { question: 'Recette de tarte ?', locale },
                    acceptsLanguages: () => browserLanguage,
                });

                await postMessage(ctx);

                const discussion = await waitForAnswer(ctx.body.discussionId);
                const content = discussion?.messages[1].content;
                expect(content).toMatch(sentence);
                expect(content).toContain('**Mon corpus**');
            },
        );

        it('creates a new discussion when the discussion id is unknown', async () => {
            const ctx = createContext({
                body: { discussionId: 'unknown', question: 'Hello?' },
            });
            await postMessage(ctx);

            expect(ctx.status).toBe(202);
            expect(ctx.body.discussionId).toMatch(UUID);
            expect(await repository.findById('unknown')).toBeNull();
            expect(
                await repository.findById(ctx.body.discussionId),
            ).not.toBeNull();
        });

        it('never uses a discussion id that is not a string', async () => {
            const existing = await repository.create();
            const ctx = createContext({
                body: { discussionId: { $ne: null }, question: 'Hello?' },
            });
            await postMessage(ctx);

            expect(ctx.status).toBe(202);
            expect(ctx.body.discussionId).not.toBe(existing._id);
            expect((await repository.findById(existing._id))?.messages).toEqual(
                [],
            );
        });

        it('rejects a question while one is pending', async () => {
            const first = createContext({ body: { question: 'First?' } });
            await postMessage(first);
            const { discussionId } = first.body;

            jest.mocked(checkAiSearchRateLimit).mockClear();
            const second = createContext({
                body: { discussionId, question: 'Second?' },
            });
            await postMessage(second);

            expect(second.status).toBe(409);
            expect(second.body).toEqual({ error: 'ai_search_answer_pending' });
            // a refused question does not count against the quota
            expect(checkAiSearchRateLimit).not.toHaveBeenCalled();
            expect(
                (await repository.findById(discussionId))?.messages,
            ).toHaveLength(2);
        });

        it('rejects a question when the discussion is full', async () => {
            const discussion = await repository.create();
            await db.collection('aiSearchDiscussion').updateOne(
                { _id: discussion._id },
                {
                    $set: {
                        messages: Array.from({ length: 100 }, (_, index) => ({
                            id: `m${index}`,
                            role: index % 2 ? 'assistant' : 'user',
                            content: 'x',
                            status: index % 2 ? 'done' : undefined,
                            createdAt: new Date(),
                        })),
                    },
                },
            );
            const ctx = createContext({
                body: { discussionId: discussion._id, question: 'More?' },
            });
            await postMessage(ctx);

            expect(ctx.status).toBe(409);
            expect(ctx.body).toEqual({ error: 'ai_search_discussion_full' });
            expect(runAiSearchRoutine).not.toHaveBeenCalled();
            expect(checkAiSearchRateLimit).not.toHaveBeenCalled();
        });

        it('stores no question when the fields cannot be read', async () => {
            const discussion = await repository.create();
            const ctx = createContext({
                body: { discussionId: discussion._id, question: 'Hello?' },
                findFields: async () => {
                    throw new Error('MongoDB is down');
                },
            });

            await expect(postMessage(ctx)).rejects.toThrow('MongoDB is down');

            expect(
                (await repository.findById(discussion._id))?.messages,
            ).toEqual([]);
            expect(runAiSearchRoutine).not.toHaveBeenCalled();
        });

        it('stores no question when the out-of-scope answer cannot be written', async () => {
            jest.mocked(getOutOfScopeAnswer).mockImplementationOnce(() => {
                throw new Error('No translations');
            });
            const discussion = await repository.create();
            const ctx = createContext({
                body: { discussionId: discussion._id, question: 'Hello?' },
            });

            await expect(postMessage(ctx)).rejects.toThrow('No translations');

            expect(
                (await repository.findById(discussion._id))?.messages,
            ).toEqual([]);
            expect(runAiSearchRoutine).not.toHaveBeenCalled();
        });

        it('accepts a question after a stale pending answer, which expires', async () => {
            const discussion = await repository.create();
            const old = new Date(Date.now() - 10 * 60 * 1000);
            await db.collection('aiSearchDiscussion').updateOne(
                { _id: discussion._id },
                {
                    $set: {
                        messages: [
                            {
                                id: 'u0',
                                role: 'user',
                                content: 'Lost?',
                                createdAt: old,
                            },
                            {
                                id: 'a0',
                                role: 'assistant',
                                content: '',
                                status: 'pending',
                                createdAt: old,
                            },
                        ],
                    },
                },
            );
            const ctx = createContext({
                body: { discussionId: discussion._id, question: 'Again?' },
            });
            await postMessage(ctx);

            expect(ctx.status).toBe(202);
            const { messages } = (await repository.findById(discussion._id))!;
            expect(messages[1]).toMatchObject({
                status: 'error',
                error: 'ai_search_answer_error',
            });
            expect(messages).toHaveLength(4);
        });

        it('refuses when the rate limit is reached', async () => {
            jest.mocked(checkAiSearchRateLimit).mockResolvedValue({
                allowed: false,
                retryAfterSeconds: 42,
            });
            const ctx = createContext({ body: { question: 'Hello?' } });
            await postMessage(ctx);

            expect(ctx.status).toBe(429);
            expect(ctx.body).toEqual({
                error: 'ai_search_too_many_questions',
            });
            expect(ctx.headers['Retry-After']).toBe('42');
            expect(
                await db.collection('aiSearchDiscussion').countDocuments(),
            ).toBe(0);
            expect(runAiSearchRoutine).not.toHaveBeenCalled();
        });

        it('checks the reCAPTCHA token', async () => {
            jest.mocked(verifyReCaptchaToken).mockResolvedValue({
                success: false,
            });
            const ctx = createContext({
                body: { question: 'Hello?', reCaptchaToken: 'captcha' },
                antispamFilter: { active: true },
            });
            await postMessage(ctx);

            expect(verifyReCaptchaToken).toHaveBeenCalledWith(ctx, {
                reCaptchaToken: 'captcha',
            });
            expect(ctx.status).toBe(403);
            expect(ctx.body).toEqual({
                error: 'error_recaptcha_verification_failed',
            });
            expect(checkAiSearchRateLimit).not.toHaveBeenCalled();
            expect(
                await db.collection('aiSearchDiscussion').countDocuments(),
            ).toBe(0);
        });

        it('refuses a low reCAPTCHA score or a failed verification', async () => {
            jest.mocked(verifyReCaptchaToken).mockResolvedValueOnce({
                success: true,
                score: 0.1,
            });
            jest.mocked(verifyReCaptchaToken).mockRejectedValueOnce(
                new Error('network'),
            );
            for (let i = 0; i < 2; i += 1) {
                const ctx = createContext({
                    body: { question: 'Hello?', reCaptchaToken: 'captcha' },
                    antispamFilter: { active: true },
                });
                await postMessage(ctx);
                expect(ctx.status).toBe(403);
            }
        });

        it('does not check the reCAPTCHA token when the antispam filter is off', async () => {
            const ctx = createContext({ body: { question: 'Hello?' } });
            await postMessage(ctx);

            expect(verifyReCaptchaToken).not.toHaveBeenCalled();
            expect(ctx.status).toBe(202);
        });
    });

    describe('processQuestion', () => {
        const ask = async (question = 'Hello?') => {
            const discussion = await repository.create();
            const added = await repository.addQuestion(
                discussion._id,
                question,
                100,
            );
            return {
                discussionId: discussion._id,
                messageId: added!.assistant.id,
            };
        };

        // a question of `ask`, processed with no earlier answer by default
        const process = (
            ids: { discussionId: string; messageId: string },
            overrides: Partial<Parameters<typeof processQuestion>[0]> = {},
        ) =>
            processQuestion({
                repository,
                tenant: 'test',
                precomputedName: 'vectors',
                question: 'Hello?',
                history: [],
                textFields: TEXT_FIELDS,
                previousDocuments: [],
                findPublished: async () => [],
                outOfScopeAnswer: 'Hors sujet',
                ...ids,
                ...overrides,
            });

        it('processQuestion stores the answer and its documents', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'The answer [1]',
                answered: true,
                documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
            });
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId });

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'done',
                    content: 'The answer [1]',
                    documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
                }),
            );
        });

        it('stores the follow-up of the rag, without documents, when it did not answer', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'Les documents ne permettent pas de répondre [uid:/1].',
                answered: false,
                followup: 'Can you rephrase your question?',
                documents: [{ uri: 'uid:/1', title: 'One', ref: 'uid:/1' }],
            });
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId });

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'done',
                    content: 'Can you rephrase your question?',
                    documents: [],
                }),
            );
        });

        it('stores the out-of-scope answer, without documents, when the rag did not answer nor follow up', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'Les documents ne permettent pas de répondre [uid:/1].',
                answered: false,
                documents: [{ uri: 'uid:/1', title: 'One', ref: 'uid:/1' }],
            });
            const findPublished = jest.fn(async () => []);
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId }, { findPublished });

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'done',
                    content: 'Hors sujet',
                    documents: [],
                }),
            );
            expect(findPublished).not.toHaveBeenCalled();
        });

        it('gives an answer the documents of the earlier answers it cites', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValueOnce({
                answer: 'First [uid:/old]',
                answered: true,
                documents: [{ uri: 'uid:/old', title: 'Old', ref: '7' }],
            });
            const first = createContext({ body: { question: 'First?' } });
            await postMessage(first);
            const { discussionId } = first.body;
            await waitForAnswer(discussionId);

            jest.mocked(runAiSearchRoutine).mockResolvedValueOnce({
                answer: 'Second [uid:/old]',
                answered: true,
                documents: [],
            });
            const second = createContext({
                body: { discussionId, question: 'Second?' },
            });
            await postMessage(second);
            const discussion = await waitForAnswer(discussionId);

            expect(discussion?.messages[3]).toEqual(
                expect.objectContaining({
                    content: 'Second [uid:/old]',
                    documents: [{ uri: 'uid:/old', title: 'Old', ref: '7' }],
                }),
            );
        });

        it('gives an answer the title of the published resources it cites, not of the removed ones', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValueOnce({
                answer: 'See [uid:/1], [uid:/pub], [uid:/sub] and [uid:/gone]',
                answered: true,
                documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
            });
            const context = createContext({
                body: { question: 'First?' },
                findFields: async () => [
                    RESUME_FIELD,
                    { name: 'title', overview: 1 },
                    { name: 'subTitle', overview: 5, subresourceId: 'sr' },
                ],
                publishedResources: [
                    {
                        uri: 'uid:/pub',
                        versions: [{ title: 'Old title' }, { title: 'Pub' }],
                    },
                    {
                        uri: 'uid:/sub',
                        subresourceId: 'sr',
                        versions: [{ subTitle: 'Sub' }],
                    },
                    {
                        uri: 'uid:/gone',
                        removedAt: new Date(),
                        versions: [{ title: 'Removed' }],
                    },
                ],
            });
            await postMessage(context);
            const discussion = await waitForAnswer(context.body.discussionId);

            // a removed resource is no chip: its marker is removed
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    content: 'See [uid:/1], [uid:/pub], [uid:/sub] and',
                    documents: [
                        { uri: 'uid:/1', title: 'One', ref: '1' },
                        { uri: 'uid:/pub', title: 'Pub' },
                        { uri: 'uid:/sub', title: 'Sub' },
                    ],
                }),
            );
        });

        it('sends the answered turns of the discussion as the history', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValueOnce({
                answer: 'First answer',
                answered: true,
                documents: [],
            });
            const first = createContext({ body: { question: 'First?' } });
            await postMessage(first);
            const { discussionId } = first.body;
            await waitForAnswer(discussionId);

            const second = createContext({
                body: { discussionId, question: 'Second?' },
            });
            await postMessage(second);

            expect(second.status).toBe(202);
            expect(runAiSearchRoutine).toHaveBeenLastCalledWith({
                tenant: 'test',
                precomputedName: 'vectors',
                question: 'Second?',
                history: [
                    { role: 'user', content: 'First?' },
                    { role: 'assistant', content: 'First answer' },
                ],
                textFields: TEXT_FIELDS,
                debug: false,
            });
        });

        it('processQuestion stores the cited resources and removes the unknown citations', async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'A [uid:/1] B [uid:/old] C [uid:/x].',
                answered: true,
                documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
            });
            const { discussionId, messageId } = await ask();

            await process(
                { discussionId, messageId },
                {
                    previousDocuments: [
                        { uri: 'uid:/old', title: 'Old', ref: '7' },
                    ],
                },
            );

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'done',
                    content: 'A [uid:/1] B [uid:/old] C.',
                    documents: [
                        { uri: 'uid:/1', title: 'One', ref: '1' },
                        { uri: 'uid:/old', title: 'Old', ref: '7' },
                    ],
                }),
            );
        });

        it("processQuestion stores the routine's answer when the lookup of the citations fails", async () => {
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'A [uid:/x].',
                answered: true,
                documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
            });
            const { discussionId, messageId } = await ask();

            await process(
                { discussionId, messageId },
                {
                    findPublished: async () => {
                        throw new Error('db');
                    },
                },
            );

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'done',
                    content: 'A [uid:/x].',
                    documents: [{ uri: 'uid:/1', title: 'One', ref: '1' }],
                }),
            );
            expect(getLogger('test').error).toHaveBeenCalled();
        });

        it('processQuestion stores an error when the routine fails', async () => {
            jest.mocked(runAiSearchRoutine).mockRejectedValue(
                new Error('RAG down'),
            );
            const { discussionId, messageId } = await ask();

            await expect(
                process({ discussionId, messageId }),
            ).resolves.toBeUndefined();

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'error',
                    error: 'ai_search_answer_error',
                }),
            );
            expect(getLogger('test').error).toHaveBeenCalled();
        });

        it('processQuestion keeps the calls of a failed routine, in debug mode', async () => {
            const debug = { rag: { request: { question: 'Hello?' } } };
            jest.mocked(runAiSearchRoutine).mockRejectedValue(
                Object.assign(new Error('no answer'), { debug }),
            );
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId }, { debug: true });

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1]).toEqual(
                expect.objectContaining({ status: 'error', debug }),
            );
        });

        it('processQuestion adds the out-of-scope answer to the calls, in debug mode', async () => {
            const debug = { rag: { response: { answered: false } } };
            jest.mocked(runAiSearchRoutine).mockResolvedValue({
                answer: 'Pas de réponse',
                answered: false,
                documents: [],
                debug,
            });
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId }, { debug: true });

            const discussion = await repository.findById(discussionId);
            expect(discussion?.messages[1].debug).toEqual({
                ...debug,
                outOfScopeAnswer: { response: 'Hors sujet' },
            });
        });

        it('processQuestion logs the cause the workers answered', async () => {
            const badRequest = Object.assign(new Error('Bad Request'), {
                status: 400,
                responseText: JSON.stringify({
                    message: 'item #1 [delegate] <Error: …>',
                    stack: 'Error: …',
                    sourceError: {
                        message: 'No query vector',
                        stack: 'Error: No query vector',
                    },
                }),
            });
            jest.mocked(runAiSearchRoutine).mockRejectedValue(
                Object.assign(
                    new Error('item #1 [URLConnect] <Error: Bad Request>'),
                    { sourceError: badRequest },
                ),
            );
            const { discussionId, messageId } = await ask();

            await process({ discussionId, messageId });

            expect(getLogger('test').error).toHaveBeenCalledWith(
                expect.stringContaining(
                    '[URLConnect] <Error: Bad Request> (cause: No query vector)',
                ),
            );
        });

        it('processQuestion never rejects, even when the database fails', async () => {
            jest.mocked(runAiSearchRoutine).mockRejectedValue(
                new Error('RAG down'),
            );
            const failing = {
                ...repository,
                completeAnswer: jest.fn().mockRejectedValue(new Error('db')),
                failAnswer: jest.fn().mockRejectedValue(new Error('db')),
            };

            await expect(
                process(
                    { discussionId: 'd', messageId: 'm' },
                    { repository: failing },
                ),
            ).resolves.toBeUndefined();
            expect(getLogger('test').error).toHaveBeenCalledTimes(2);
        });
    });

    describe('getDiscussion', () => {
        it('returns the discussion id and its messages', async () => {
            const first = createContext({ body: { question: 'Hello?' } });
            await postMessage(first);
            const { discussionId } = first.body;

            const ctx = createContext();
            await getDiscussion(ctx, discussionId);

            expect(ctx.status).toBe(200);
            expect(ctx.body).toEqual({
                discussionId,
                messages: first.body.messages,
            });
        });

        it('turns a stale pending answer into an error', async () => {
            const { _id: discussionId } = await repository.create();
            await repository.addQuestion(discussionId, 'Hello?', 100);
            await db.collection('aiSearchDiscussion').updateOne(
                { _id: discussionId },
                {
                    $set: {
                        'messages.$[].createdAt': new Date(
                            Date.now() - getAiSearchPendingTimeout() - 1000,
                        ),
                    },
                },
            );

            const ctx = createContext();
            await getDiscussion(ctx, discussionId);

            expect(ctx.status).toBe(200);
            expect(ctx.body.messages[1]).toEqual(
                expect.objectContaining({
                    status: 'error',
                    error: 'ai_search_answer_error',
                }),
            );
        });

        it('keeps a recent pending answer pending', async () => {
            const { _id: discussionId } = await repository.create();
            await repository.addQuestion(discussionId, 'Hello?', 100);

            const ctx = createContext();
            await getDiscussion(ctx, discussionId);

            expect(ctx.body.messages[1].status).toBe('pending');
        });

        it('returns 404 for an unknown discussion', async () => {
            const ctx = createContext();
            await getDiscussion(ctx, 'unknown');

            expect(ctx.status).toBe(404);
        });
    });

    describe('deleteDiscussion', () => {
        it('deletes the discussion', async () => {
            const { _id } = await repository.create();

            const ctx = createContext();
            await deleteDiscussion(ctx, _id);

            expect(ctx.status).toBe(204);
            expect(await repository.findById(_id)).toBeNull();
        });

        it('returns 404 for an unknown discussion', async () => {
            const ctx = createContext();
            await deleteDiscussion(ctx, 'unknown');

            expect(ctx.status).toBe(404);
        });

        it('drops an answer that arrives after the deletion', async () => {
            const { _id } = await repository.create();
            const added = await repository.addQuestion(_id, 'Hello?', 100);

            await deleteDiscussion(createContext(), _id);
            await repository.completeAnswer(_id, added!.assistant.id, {
                content: 'Too late',
                documents: [],
            });

            expect(await repository.findById(_id)).toBeNull();
        });
    });

    describe('getConfig', () => {
        it('returns the public config', async () => {
            const ctx = createContext();
            await getConfig(ctx);

            expect(ctx.body).toEqual({
                enabled: true,
                documentationUrl: null,
                pollIntervalMs: 2000,
                maxQuestionLength: 2000,
                maxMessages: 100,
                description: null,
            });
        });

        it('returns the scope texts of the instance', async () => {
            const ctx = createContext({
                aiSearch: {
                    enabled: true,
                    precomputedName: 'vectors',
                    description: { fr: ' Périmètre ', en: '' },
                },
            });
            await getConfig(ctx);

            expect(ctx.body.description).toEqual({ fr: 'Périmètre' });
        });

        it('is disabled without a precomputed', async () => {
            const ctx = createContext({
                aiSearch: { enabled: true, precomputedName: null },
            });
            await getConfig(ctx);

            expect(ctx.body.enabled).toBe(false);
        });
    });

    describe('postDiscussions', () => {
        const bySearchId = (a: any, b: any) =>
            a.discussionId.localeCompare(b.discussionId);

        it('returns the messages of the discussions whose ids are sent', async () => {
            const a = await repository.create();
            const b = await repository.create();
            const added = await repository.addQuestion(a._id, 'Question', 10);
            const ctx = createContext({ body: { ids: [a._id, b._id] } });
            await postDiscussions(ctx);

            expect(ctx.status).toBe(200);
            expect([...ctx.body.discussions].sort(bySearchId)).toEqual(
                [
                    {
                        discussionId: a._id,
                        messages: [
                            expect.objectContaining({ id: added!.user.id }),
                            expect.objectContaining({
                                id: added!.assistant.id,
                            }),
                        ],
                    },
                    { discussionId: b._id, messages: [] },
                ].sort(bySearchId),
            );
        });

        it('skips the ids of discussions that do not exist', async () => {
            const a = await repository.create();
            const ctx = createContext({ body: { ids: [a._id, 'gone'] } });
            await postDiscussions(ctx);

            expect(ctx.status).toBe(200);
            expect(ctx.body).toEqual({
                discussions: [{ discussionId: a._id, messages: [] }],
            });
        });

        it('returns no discussion for an empty list', async () => {
            const ctx = createContext({ body: { ids: [] } });
            await postDiscussions(ctx);

            expect(ctx.status).toBe(200);
            expect(ctx.body).toEqual({ discussions: [] });
        });

        it.each([
            {},
            { ids: 'a' },
            { ids: [{ $ne: null }] },
            { ids: [''] },
            { ids: [42] },
        ])('refuses ids that are not a list of strings: %j', async (body) => {
            const ctx = createContext({ body });
            await postDiscussions(ctx);

            expect(ctx.status).toBe(400);
            expect(ctx.body).toEqual({ error: 'ai_search_invalid_ids' });
        });

        it('refuses more ids than the bound', async () => {
            const ids = (count: number) =>
                Array.from({ length: count }, (_, i) => `id-${i}`);
            const tooMany = createContext({
                body: { ids: ids(AI_SEARCH_MAX_DISCUSSION_IDS + 1) },
            });
            await postDiscussions(tooMany);
            expect(tooMany.status).toBe(400);
            expect(tooMany.body).toEqual({ error: 'ai_search_invalid_ids' });

            const allowed = createContext({
                body: { ids: ids(AI_SEARCH_MAX_DISCUSSION_IDS) },
            });
            await postDiscussions(allowed);
            expect(allowed.status).toBe(200);
        });

        it('refuses when the AI search is disabled', async () => {
            const ctx = createContext({
                body: { ids: [] },
                aiSearch: { enabled: false },
            });
            await postDiscussions(ctx);

            expect(ctx.status).toBe(400);
            expect(ctx.body).toEqual({ error: 'ai_search_disabled' });
        });
    });
});
