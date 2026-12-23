import config from 'config';
import Koa from 'koa';
import koaBodyParser from 'koa-bodyparser';
import route from 'koa-route';
import {
    AI_SEARCH_MAX_DISCUSSION_IDS,
    getAiSearchDescription,
    getAiSearchPrecomputedName,
    getLocale,
    isAiSearchAvailable,
    Overview,
    type AiSearchDocument,
} from '@lodex/common';
import type {
    AiSearchDiscussion,
    AiSearchDiscussionRepository,
} from '../../models/aiSearchDiscussion';
import {
    checkAiSearchRateLimit,
    getAiSearchRedis,
} from '../../services/aiSearch/rateLimit';
import {
    getAiSearchPendingTimeout,
    runAiSearchRoutine,
    toTitle,
    type AiSearchRoutineError,
} from '../../services/aiSearch/runAiSearchRoutine';
import {
    resolveCitations,
    type FindPublishedDocuments,
} from '../../services/aiSearch/resolveCitations';
import { toRagHistory, type RagTurn } from '../../services/aiSearch/ragHistory';
import {
    toAiSearchTextFields,
    type AiSearchTextField,
} from '../../services/aiSearch/aiSearchTextFields';
import {
    getAiSearchSiteName,
    getOutOfScopeAnswer,
} from '../../services/aiSearch/outOfScopeAnswer';
import { getErrorChain } from '../../services/importError';
import getLogger from '../../services/logger';
import { getTheme } from '../../models/themes';
import { getResourceTitle } from '../../services/resourceTitle';
import { verifyReCaptchaToken } from './recaptcha';

type AiSearchSettings = {
    documentationUrl: string;
    maxQuestionLength: number;
    maxMessages: number;
    maxHistoryTurns: number;
    pollIntervalMs: number;
};

const ANSWER_ERROR = 'ai_search_answer_error';
const RECAPTCHA_MIN_SCORE = 0.5;

const getSettings = () => config.get<AiSearchSettings>('aiSearch');

// the routine fails as "[URLConnect] Bad Request": the cause is the error
// of the workers, at the end of the chain (their answer)
const errorMessage = (error: unknown) => {
    if (!(error instanceof Error)) {
        return String(error);
    }
    const cause = getErrorChain(error).at(-1)?.message;
    return cause && cause !== error.message
        ? `${error.message} (cause: ${cause})`
        : error.message;
};

const getPrecomputedName = (ctx: any): string | null =>
    getAiSearchPrecomputedName(ctx.configTenant?.aiSearch);

const refuse = (ctx: any, status: number, error: string) => {
    ctx.status = status;
    ctx.body = { error };
};

const isHuman = async (ctx: any, reCaptchaToken: unknown) => {
    if (!ctx.configTenant?.antispamFilter?.active) {
        return true;
    }
    try {
        const verification = await verifyReCaptchaToken(ctx, {
            reCaptchaToken:
                typeof reCaptchaToken === 'string' ? reCaptchaToken : '',
        });
        return (
            !!verification?.success &&
            (verification.score ?? 1) >= RECAPTCHA_MIN_SCORE
        );
    } catch (error) {
        getLogger(ctx.tenant).error(
            `AI search reCAPTCHA verification failed: ${errorMessage(error)}`,
        );
        return false;
    }
};

export const getConfig = async (ctx: any) => {
    const { documentationUrl, pollIntervalMs, maxQuestionLength, maxMessages } =
        getSettings();
    ctx.status = 200;
    ctx.body = {
        enabled: isAiSearchAvailable(ctx.configTenant?.aiSearch),
        documentationUrl: documentationUrl || null,
        pollIntervalMs,
        maxQuestionLength,
        maxMessages,
        description: getAiSearchDescription(ctx.configTenant?.aiSearch),
    };
};

type ProcessQuestionInput = {
    repository: AiSearchDiscussionRepository;
    tenant: string;
    precomputedName: string;
    discussionId: string;
    messageId: string;
    question: string;
    history: RagTurn[];
    textFields: AiSearchTextField[];
    // the documents of the earlier answers, which the answer may cite again
    previousDocuments: AiSearchDocument[];
    findPublished: FindPublishedDocuments;
    // stored instead of the answer when the rag could not answer from the
    // documents and wrote no follow-up asking to rephrase
    outOfScopeAnswer: string;
    // stores the calls to the web services with the answer (admins only)
    debug?: boolean;
};

// The documents of the published resources of these uris, with their title.
// Kept until the answer comes: holds the collection and the title fields
// only, not the request.
const findPublishedDocuments =
    (publishedDataset: any, fields: any[]): FindPublishedDocuments =>
    async (uris) => {
        const titleField = fields.find(
            ({ overview }) => overview === Overview.RESOURCE_TITLE,
        );
        const subResourceTitleFields = fields.filter(
            ({ overview }) => overview === Overview.SUBRESOURCE_TITLE,
        );
        const resources = await publishedDataset.findManyByUris(uris);
        // a removed resource (moderated) must not show its title in a chip
        return resources
            .filter(({ removedAt }: any) => !removedAt)
            .map((resource: any) => ({
                uri: resource.uri,
                title: toTitle(
                    getResourceTitle(
                        resource,
                        titleField,
                        subResourceTitleFields,
                    ),
                ),
            }));
    };

/**
 * The background part of a question: asks the routine, then stores the
 * answer, or an error. Never rejects: failures are logged and stored.
 */
export const processQuestion = async ({
    repository,
    tenant,
    precomputedName,
    discussionId,
    messageId,
    question,
    history,
    textFields,
    previousDocuments,
    findPublished,
    outOfScopeAnswer,
    debug = false,
}: ProcessQuestionInput): Promise<void> => {
    // the discussion id is its access secret: only the message id is logged
    const logger = getLogger(tenant);
    try {
        const result = await runAiSearchRoutine({
            tenant,
            precomputedName,
            question,
            history,
            textFields,
            debug,
        });
        // the answer of the rag is replaced by its follow-up, in the language
        // of the question, else by the out-of-scope answer: neither cites the
        // documents
        if (!result.answered) {
            const content = result.followup || outOfScopeAnswer;
            await repository.completeAnswer(discussionId, messageId, {
                content,
                documents: [],
                // shows what the visitor got instead of the answer of the rag
                debug: result.debug && {
                    ...result.debug,
                    outOfScopeAnswer: { response: content },
                },
            });
            return;
        }
        let resolved: { answer: string; documents: AiSearchDocument[] } =
            result;
        // a failed lookup must not lose the answer: stored as the routine
        // returned it
        try {
            resolved = await resolveCitations({
                ...result,
                previousDocuments,
                findPublished,
            });
        } catch (error) {
            logger.error(
                `AI search citations of ${messageId} not resolved: ${errorMessage(error)}`,
            );
        }
        await repository.completeAnswer(discussionId, messageId, {
            content: resolved.answer,
            documents: resolved.documents,
            debug: result.debug,
        });
    } catch (error) {
        logger.error(
            `AI search answer ${messageId} failed: ${errorMessage(error)}`,
        );
        try {
            await repository.failAnswer(
                discussionId,
                messageId,
                ANSWER_ERROR,
                (error as AiSearchRoutineError)?.debug,
            );
        } catch (failError) {
            logger.error(
                `AI search answer ${messageId} could not be marked as failed: ${errorMessage(failError)}`,
            );
        }
    }
};

// the language the site is shown in, sent by the public app (the visitor
// may have switched it), else the one of the browser, else English
const getVisitorLanguage = (ctx: any, locale: unknown): 'fr' | 'en' => {
    if (locale === 'fr' || locale === 'en') {
        return locale;
    }
    return getLocale(ctx) === 'fr' ? 'fr' : 'en';
};

const getPendingCutoff = () =>
    new Date(Date.now() - getAiSearchPendingTimeout());

const hasStalePending = (discussion: AiSearchDiscussion, cutoff: Date) =>
    discussion.messages.some(
        ({ status, createdAt }) =>
            status === 'pending' && new Date(createdAt) < cutoff,
    );

// Why the discussion cannot take a question now (an answer older than the
// cutoff does not count: it is expired), or null. Same rule as addQuestion.
const getRefusal = (
    discussion: AiSearchDiscussion,
    maxMessages: number,
    cutoff: Date,
) => {
    const pending = discussion.messages.some(
        ({ status, createdAt }) =>
            status === 'pending' && new Date(createdAt) >= cutoff,
    );
    if (pending) {
        return 'ai_search_answer_pending';
    }
    return discussion.messages.length > maxMessages - 2
        ? 'ai_search_discussion_full'
        : null;
};

export const postMessage = async (ctx: any) => {
    const { maxQuestionLength, maxMessages, maxHistoryTurns } = getSettings();
    const repository: AiSearchDiscussionRepository = ctx.aiSearchDiscussion;
    const { discussionId, question, reCaptchaToken, locale, debug } =
        ctx.request.body ?? {};

    const precomputedName = getPrecomputedName(ctx);
    if (!precomputedName) {
        return refuse(ctx, 400, 'ai_search_disabled');
    }

    const trimmedQuestion = typeof question === 'string' ? question.trim() : '';
    if (!trimmedQuestion || trimmedQuestion.length > maxQuestionLength) {
        return refuse(ctx, 400, 'ai_search_invalid_question');
    }

    if (!(await isHuman(ctx, reCaptchaToken))) {
        return refuse(ctx, 403, 'error_recaptcha_verification_failed');
    }

    // only a string: an object would be a MongoDB query matching any discussion
    const existing =
        typeof discussionId === 'string' && discussionId
            ? await repository.findById(discussionId)
            : null;

    // refused before the rate limit: a question that is not asked does not
    // count against the visitor's quota
    const cutoff = getPendingCutoff();
    const refusal = existing && getRefusal(existing, maxMessages, cutoff);
    if (refusal) {
        return refuse(ctx, 409, refusal);
    }

    const rateLimit = await checkAiSearchRateLimit(
        getAiSearchRedis(),
        ctx.tenant,
        ctx.ip,
    );
    if (!rateLimit.allowed) {
        ctx.set('Retry-After', String(rateLimit.retryAfterSeconds));
        return refuse(ctx, 429, 'ai_search_too_many_questions');
    }

    // read before the question is stored: a failure leaves no pending answer
    const [fields, characteristics] = await Promise.all([
        ctx.field.findAll(),
        ctx.publishedCharacteristic.findLastVersion(),
    ]);
    const textFields = toAiSearchTextFields(fields);
    const datasetTitleField = fields.find(
        ({ overview }: { overview?: number }) =>
            overview === Overview.DATASET_TITLE,
    );
    const siteName = getAiSearchSiteName({
        themeVariables: getTheme(ctx.configTenant.theme)
            ?.customTemplateVariables,
        tenantVariables: ctx.configTenant.front?.theme,
        datasetTitle: datasetTitleField?.name
            ? characteristics?.[datasetTitleField.name]
            : undefined,
        tenant: ctx.tenant,
    });
    const outOfScopeAnswer = getOutOfScopeAnswer(
        getVisitorLanguage(ctx, locale),
        siteName,
    );

    const discussion = existing ?? (await repository.create());

    // an answer lost by a restarted process must not block the discussion
    if (hasStalePending(discussion, cutoff)) {
        await repository.expirePending(discussion._id, cutoff, ANSWER_ERROR);
    }
    // still guarded: another request may have added a question meanwhile
    const added = await repository.addQuestion(
        discussion._id,
        trimmedQuestion,
        maxMessages,
    );
    if (!added) {
        const current = await repository.findById(discussion._id);
        return refuse(
            ctx,
            409,
            (current && getRefusal(current, maxMessages, cutoff)) ||
                'ai_search_discussion_full',
        );
    }

    ctx.status = 202;
    ctx.body = {
        discussionId: discussion._id,
        messages: [added.user, added.assistant],
    };

    void processQuestion({
        repository,
        tenant: ctx.tenant,
        precomputedName,
        discussionId: discussion._id,
        messageId: added.assistant.id,
        question: trimmedQuestion,
        history: toRagHistory(added.previousMessages, maxHistoryTurns),
        textFields,
        previousDocuments: added.previousMessages.flatMap(
            ({ documents }) => documents ?? [],
        ),
        findPublished: findPublishedDocuments(ctx.publishedDataset, fields),
        outOfScopeAnswer,
        // the calls show the internal answers of the services: admins only
        debug: debug === true && !!ctx.state?.isAdmin,
    });
};

export const getDiscussion = async (ctx: any, discussionId: string) => {
    const repository: AiSearchDiscussionRepository = ctx.aiSearchDiscussion;
    let discussion = await repository.findById(discussionId);
    if (!discussion) {
        ctx.status = 404;
        return;
    }
    // polled every few seconds: write only when an answer has expired
    const cutoff = getPendingCutoff();
    if (hasStalePending(discussion, cutoff)) {
        await repository.expirePending(discussionId, cutoff, ANSWER_ERROR);
        discussion = (await repository.findById(discussionId)) ?? discussion;
    }
    ctx.status = 200;
    ctx.body = { discussionId: discussion._id, messages: discussion.messages };
};

// the id is the only proof of access, as for reading the discussion
export const deleteDiscussion = async (ctx: any, discussionId: string) => {
    const repository: AiSearchDiscussionRepository = ctx.aiSearchDiscussion;
    ctx.status = (await repository.delete(discussionId)) ? 204 : 404;
};

const isDiscussionIds = (ids: unknown): ids is string[] =>
    Array.isArray(ids) &&
    ids.length <= AI_SEARCH_MAX_DISCUSSION_IDS &&
    ids.every((id) => typeof id === 'string' && id !== '');

// The ids are secrets: they come in the body, never in the URL, and are not
// logged. Ids of discussions that do not exist are skipped.
export const postDiscussions = async (ctx: any) => {
    const repository: AiSearchDiscussionRepository = ctx.aiSearchDiscussion;
    const { ids } = ctx.request.body ?? {};

    if (!getPrecomputedName(ctx)) {
        return refuse(ctx, 400, 'ai_search_disabled');
    }
    // only strings: an object would be a MongoDB query
    if (!isDiscussionIds(ids)) {
        return refuse(ctx, 400, 'ai_search_invalid_ids');
    }

    const discussions = await repository.findByIds(ids);
    ctx.status = 200;
    ctx.body = {
        discussions: discussions.map(({ _id, messages }) => ({
            discussionId: _id,
            messages,
        })),
    };
};

const handleErrors = async (ctx: any, next: any) => {
    try {
        await next();
    } catch (error) {
        // a body that is not JSON or too large (koa-bodyparser)
        const status = (error as { status?: number })?.status;
        if (status && status >= 400 && status < 500) {
            return refuse(ctx, status, 'ai_search_invalid_question');
        }
        getLogger(ctx.tenant).error(
            `AI search request failed: ${errorMessage(error)}`,
        );
        // no detail: this API is public
        refuse(ctx, 500, ANSWER_ERROR);
    }
};

const app = new Koa();

app.use(handleErrors);
app.use(route.get('/config', getConfig));
app.use(route.get('/:discussionId', getDiscussion));
app.use(route.delete('/:discussionId', deleteDiscussion));
app.use(koaBodyParser({ enableTypes: ['json'], jsonLimit: '32kb' }));
app.use(route.post('/messages', postMessage));
app.use(route.post('/discussions', postDiscussions));

export default app;
