import { randomUUID } from 'crypto';
import type { Db } from 'mongodb';
import type {
    AiSearchDebug,
    AiSearchDocument,
    AiSearchMessage,
} from '@lodex/common';
import { getCreatedCollection } from './utils';

export type AiSearchDiscussion = {
    _id: string;
    messages: AiSearchMessage[];
    createdAt: Date;
    updatedAt: Date;
};

export type AiSearchDiscussionRepository = {
    create(): Promise<AiSearchDiscussion>;
    findById(id: string): Promise<AiSearchDiscussion | null>;
    // does not expire pending answers: a pending message is not searched
    findByIds(ids: string[]): Promise<AiSearchDiscussion[]>;
    // true when a discussion was removed; an answer computed for it afterwards
    // updates nothing
    delete(id: string): Promise<boolean>;
    // Appends the user message and a pending assistant message, only if the
    // last message is not pending and the discussion has room for 2 more.
    // Returns null when refused (pending or full): the caller tells which.
    // `previousMessages` are the messages before this question, for the history.
    addQuestion(
        id: string,
        question: string,
        maxMessages: number,
    ): Promise<{
        user: AiSearchMessage;
        assistant: AiSearchMessage;
        previousMessages: AiSearchMessage[];
    } | null>;
    completeAnswer(
        id: string,
        messageId: string,
        answer: {
            content: string;
            documents: AiSearchDocument[];
            debug?: AiSearchDebug;
        },
    ): Promise<void>;
    failAnswer(
        id: string,
        messageId: string,
        error: string,
        debug?: AiSearchDebug,
    ): Promise<void>;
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

        async findByIds(ids) {
            return collection.find({ _id: { $in: ids } }).toArray();
        },

        async delete(id) {
            const { deletedCount } = await collection.deleteOne({ _id: id });
            return deletedCount === 1;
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
            // the document before the update: its messages are the history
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
                ? { user, assistant, previousMessages: previous.messages }
                : null;
        },

        async completeAnswer(id, messageId, { content, documents, debug }) {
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
                        ...(debug && { 'messages.$.debug': debug }),
                        updatedAt: new Date(),
                    },
                },
            );
        },

        async failAnswer(id, messageId, error, debug) {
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
                        ...(debug && { 'messages.$.debug': debug }),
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
