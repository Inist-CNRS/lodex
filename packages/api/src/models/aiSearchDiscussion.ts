import { randomUUID } from 'crypto';
import type { Db } from 'mongodb';
import type { AiSearchDocument, AiSearchMessage } from '@lodex/common';
import { getCreatedCollection } from './utils';

export type AiSearchDiscussion = {
    _id: string;
    token: string | null;
    messages: AiSearchMessage[];
    createdAt: Date;
    updatedAt: Date;
};

export type AiSearchDiscussionRepository = {
    create(): Promise<AiSearchDiscussion>;
    findById(id: string): Promise<AiSearchDiscussion | null>;
    // Appends the user message and a pending assistant message, only if the
    // last message is not pending and the discussion has room for 2 more.
    // Returns null when refused (pending or full): the caller tells which.
    // `token` is the RAG session of the discussion, to send with the question.
    addQuestion(
        id: string,
        question: string,
        maxMessages: number,
    ): Promise<{
        user: AiSearchMessage;
        assistant: AiSearchMessage;
        token: string | null;
    } | null>;
    completeAnswer(
        id: string,
        messageId: string,
        answer: {
            content: string;
            documents: AiSearchDocument[];
            token: string | null;
        },
    ): Promise<void>;
    failAnswer(id: string, messageId: string, error: string): Promise<void>;
    // Turns pending assistant messages created before `before` into errors.
    expirePending(id: string, before: Date, error: string): Promise<void>;
};

export default async (db: Db): Promise<AiSearchDiscussionRepository> => {
    const collection = await getCreatedCollection<AiSearchDiscussion>(
        db,
        'aiSearchDiscussion',
    );

    return {
        async create() {
            const now = new Date();
            const discussion: AiSearchDiscussion = {
                _id: randomUUID(),
                token: null,
                messages: [],
                createdAt: now,
                updatedAt: now,
            };
            await collection.insertOne(discussion);
            return discussion;
        },

        async findById(id) {
            return collection.findOne({ _id: id });
        },

        async addQuestion(id, question, maxMessages) {
            const now = new Date();
            const user: AiSearchMessage = {
                id: randomUUID(),
                role: 'user',
                content: question,
                createdAt: now,
            };
            const assistant: AiSearchMessage = {
                id: randomUUID(),
                role: 'assistant',
                content: '',
                status: 'pending',
                createdAt: now,
            };
            // the document before the update: its token is left unchanged
            const previous = await collection.findOneAndUpdate(
                {
                    _id: id,
                    'messages.status': { $ne: 'pending' },
                    [`messages.${maxMessages - 2}`]: { $exists: false },
                },
                {
                    $push: { messages: { $each: [user, assistant] } },
                    $set: { updatedAt: now },
                },
            );
            return previous
                ? { user, assistant, token: previous.token ?? null }
                : null;
        },

        async completeAnswer(id, messageId, { content, documents, token }) {
            // only a pending answer: an expired one stays an error
            await collection.updateOne(
                {
                    _id: id,
                    messages: {
                        $elemMatch: { id: messageId, status: 'pending' },
                    },
                },
                {
                    $set: {
                        'messages.$.content': content,
                        'messages.$.documents': documents,
                        'messages.$.status': 'done',
                        token,
                        updatedAt: new Date(),
                    },
                },
            );
        },

        async failAnswer(id, messageId, error) {
            // only a pending answer: a done or expired one is kept as is
            await collection.updateOne(
                {
                    _id: id,
                    messages: {
                        $elemMatch: { id: messageId, status: 'pending' },
                    },
                },
                {
                    $set: {
                        'messages.$.status': 'error',
                        'messages.$.error': error,
                        updatedAt: new Date(),
                    },
                },
            );
        },

        async expirePending(id, before, error) {
            // called on every poll: no write when nothing expires
            await collection.updateOne(
                {
                    _id: id,
                    messages: {
                        $elemMatch: {
                            status: 'pending',
                            createdAt: { $lt: before },
                        },
                    },
                },
                {
                    $set: {
                        'messages.$[pending].status': 'error',
                        'messages.$[pending].error': error,
                        updatedAt: new Date(),
                    },
                },
                {
                    arrayFilters: [
                        {
                            'pending.status': 'pending',
                            'pending.createdAt': { $lt: before },
                        },
                    ],
                },
            );
        },
    };
};
