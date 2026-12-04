import { MongoClient } from 'mongodb';
import createAiSearchDiscussionModel, {
    type AiSearchDiscussionRepository,
} from './aiSearchDiscussion';

describe('aiSearchDiscussion', () => {
    const connectionStringURI = process.env.MONGODB_URI_FOR_TESTS as string;
    let db: any;
    let connection: any;
    let repository: AiSearchDiscussionRepository;

    beforeAll(async () => {
        connection = await MongoClient.connect(connectionStringURI);
        db = connection.db();
        repository = await createAiSearchDiscussionModel(db);
    });

    afterAll(async () => {
        await connection.close();
    });

    beforeEach(async () => db.dropDatabase());

    it('create returns a discussion with a uuid id, no token and no message', async () => {
        const discussion = await repository.create();

        expect(discussion).toEqual({
            _id: expect.stringMatching(/^[0-9a-f-]{36}$/),
            token: null,
            messages: [],
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
        });
        expect(await repository.findById(discussion._id)).toEqual(discussion);
    });

    it('findById returns null for an unknown id', async () => {
        expect(await repository.findById('unknown')).toBeNull();
    });

    it('addQuestion appends a user message and a pending assistant message', async () => {
        const { _id } = await repository.create();

        const result = await repository.addQuestion(_id, 'Hello?', 100);

        expect(result?.user).toMatchObject({
            role: 'user',
            content: 'Hello?',
        });
        expect(result?.assistant).toMatchObject({
            role: 'assistant',
            content: '',
            status: 'pending',
        });
        const discussion = await repository.findById(_id);
        expect(discussion?.messages).toEqual([result?.user, result?.assistant]);
        expect(result?.user.id).not.toEqual(result?.assistant.id);
    });

    it('addQuestion refuses while the last message is pending', async () => {
        const { _id } = await repository.create();
        await repository.addQuestion(_id, 'First', 100);

        expect(await repository.addQuestion(_id, 'Second', 100)).toBeNull();
        expect((await repository.findById(_id))?.messages).toHaveLength(2);
    });

    it('addQuestion refuses when the discussion is full', async () => {
        const { _id } = await repository.create();
        const first = await repository.addQuestion(_id, 'First', 2);
        await repository.completeAnswer(_id, first!.assistant.id, {
            content: 'Answer',
            documents: [],
            token: null,
        });

        expect(await repository.addQuestion(_id, 'Second', 2)).toBeNull();
        expect((await repository.findById(_id))?.messages).toHaveLength(2);
    });

    it('addQuestion accepts a new question after a completed answer', async () => {
        const { _id } = await repository.create();
        const first = await repository.addQuestion(_id, 'First', 4);
        await repository.completeAnswer(_id, first!.assistant.id, {
            content: 'Answer',
            documents: [],
            token: null,
        });

        expect(await repository.addQuestion(_id, 'Second', 4)).not.toBeNull();
    });

    it('addQuestion returns null for an unknown discussion', async () => {
        expect(await repository.addQuestion('unknown', 'Q', 100)).toBeNull();
    });

    it('completeAnswer sets the answer, its documents and the token', async () => {
        const { _id } = await repository.create();
        const { assistant } = (await repository.addQuestion(_id, 'Q', 100))!;
        const documents = [{ uri: 'uid:/1', title: 'Doc', ref: '1' }];

        await repository.completeAnswer(_id, assistant.id, {
            content: 'Answer',
            documents,
            token: 'token-1',
        });

        const discussion = await repository.findById(_id);
        expect(discussion?.token).toBe('token-1');
        expect(discussion?.messages[1]).toMatchObject({
            id: assistant.id,
            content: 'Answer',
            status: 'done',
            documents,
        });
    });

    it('failAnswer keeps the previous token', async () => {
        const { _id } = await repository.create();
        const first = (await repository.addQuestion(_id, 'Q1', 100))!;
        await repository.completeAnswer(_id, first.assistant.id, {
            content: 'A1',
            documents: [],
            token: 'token-1',
        });
        const second = (await repository.addQuestion(_id, 'Q2', 100))!;

        await repository.failAnswer(_id, second.assistant.id, 'boom');

        const discussion = await repository.findById(_id);
        expect(discussion?.token).toBe('token-1');
        expect(discussion?.messages[3]).toMatchObject({
            status: 'error',
            error: 'boom',
        });
    });

    it('expirePending only expires answers older than the date', async () => {
        const { _id } = await repository.create();
        const old = (await repository.addQuestion(_id, 'Old', 100))!;
        await db
            .collection('aiSearchDiscussion')
            .updateOne(
                { _id, 'messages.id': old.assistant.id },
                { $set: { 'messages.$.createdAt': new Date(1000) } },
            );

        await repository.expirePending(_id, new Date(5000), 'timeout');
        let discussion = await repository.findById(_id);
        expect(discussion?.messages[1]).toMatchObject({
            status: 'error',
            error: 'timeout',
        });

        const recent = (await repository.addQuestion(_id, 'Recent', 100))!;
        await repository.expirePending(_id, new Date(5000), 'timeout');
        discussion = await repository.findById(_id);
        expect(discussion?.messages[3]).toMatchObject({
            id: recent.assistant.id,
            status: 'pending',
        });
    });

    it('expirePending writes nothing when no answer expires', async () => {
        const { _id } = await repository.create();
        await repository.addQuestion(_id, 'Recent', 100);
        const before = await repository.findById(_id);

        await repository.expirePending(_id, new Date(5000), 'timeout');

        const after = await repository.findById(_id);
        expect(after?.updatedAt).toEqual(before?.updatedAt);
        expect(after?.messages[1].status).toBe('pending');
    });

    it('completeAnswer does not overwrite an expired answer', async () => {
        const { _id } = await repository.create();
        const { assistant } = (await repository.addQuestion(_id, 'Q', 100))!;
        await repository.expirePending(
            _id,
            new Date(Date.now() + 1000),
            'timeout',
        );

        await repository.completeAnswer(_id, assistant.id, {
            content: 'Too late',
            documents: [],
            token: 'token-late',
        });

        const discussion = await repository.findById(_id);
        expect(discussion?.token).toBeNull();
        expect(discussion?.messages[1]).toMatchObject({
            status: 'error',
            error: 'timeout',
            content: '',
        });
    });

    it('failAnswer does not overwrite a completed answer', async () => {
        const { _id } = await repository.create();
        const { assistant } = (await repository.addQuestion(_id, 'Q', 100))!;
        await repository.completeAnswer(_id, assistant.id, {
            content: 'Answer',
            documents: [],
            token: 'token-1',
        });

        await repository.failAnswer(_id, assistant.id, 'boom');

        const discussion = await repository.findById(_id);
        expect(discussion?.messages[1]).toMatchObject({
            status: 'done',
            content: 'Answer',
        });
        expect(discussion?.messages[1]).not.toHaveProperty('error');
    });
});
