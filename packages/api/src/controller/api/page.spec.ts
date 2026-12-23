import { MongoClient, ObjectId, type Db } from 'mongodb';
import createAnnotationModel from '../../models/annotation';
import createFieldModel from '../../models/field';
import createPageModel from '../../models/page';
import { deletePage, getPages, postPage, putPage } from './page';

describe('page routes', () => {
    let connection: MongoClient;
    let db: Db;
    let repositories: any;

    beforeAll(async () => {
        connection = await MongoClient.connect(
            process.env.MONGODB_URI_FOR_TESTS as string,
        );
        db = connection.db();
        repositories = {
            page: await createPageModel(db),
            field: await createFieldModel(db),
            annotation: await createAnnotationModel(db),
        };
    });

    afterAll(async () => {
        await connection.close();
    });

    beforeEach(async () => {
        await db.collection('page').deleteMany({});
        await db.collection('field').deleteMany({});
        await db.collection('annotation').deleteMany({});
    });

    const createCtx = (body?: unknown): any => ({
        ...repositories,
        request: { body },
    });

    const post = async (body: unknown) => {
        const ctx = createCtx(body);
        await postPage(ctx);
        return ctx;
    };

    it('should create a hidden page, with the known properties only', async () => {
        const ctx = await post({
            name: ' Animaux marins ',
            slug: 'animaux-marins',
            _id: 'mine',
            role: 'admin',
        });

        expect(ctx.body).toEqual({
            _id: expect.any(ObjectId),
            name: 'Animaux marins',
            slug: 'animaux-marins',
            visible: false,
            layout: 'classic',
            searchAndFacets: false,
        });
        const listCtx = createCtx();
        await getPages(listCtx);
        expect(listCtx.body).toEqual([ctx.body]);
    });

    it.each([
        [{ name: '  ', slug: 'a' }, 'page_name_required'],
        [{ slug: 'a' }, 'page_name_required'],
        [{ name: 'A', slug: '' }, 'page_slug_invalid'],
        [{ name: 'A', slug: { $ne: '' } }, 'page_slug_invalid'],
        [{ name: 'A', slug: 'graph' }, 'page_slug_reserved'],
        [undefined, 'page_name_required'],
    ])('should refuse %j', async (body, error) => {
        const ctx = await post(body);
        expect(ctx.status).toBe(400);
        expect(ctx.body).toEqual({ error });
        expect(await repositories.page.findAll()).toEqual([]);
    });

    it('should answer 409 on a slug already used, on creation and update', async () => {
        await post({ name: 'A', slug: 'a' });
        const duplicate = await post({ name: 'A2', slug: 'a' });
        expect(duplicate.status).toBe(409);
        expect(duplicate.body).toEqual({ error: 'page_slug_already_used' });

        const { body } = await post({ name: 'B', slug: 'b' });
        const ctx = createCtx({ name: 'B', slug: 'a' });
        await putPage(ctx, body._id.toString());
        expect(ctx.status).toBe(409);
    });

    it('should update a page, keeping its own slug', async () => {
        const { body } = await post({ name: 'A', slug: 'a' });
        const ctx = createCtx({ name: 'B', slug: 'a', visible: true });
        await putPage(ctx, body._id.toString());
        expect(ctx.body).toEqual({
            _id: body._id,
            name: 'B',
            slug: 'a',
            visible: true,
            layout: 'classic',
            searchAndFacets: false,
        });
    });

    it.each([
        ['summary', 'summary'],
        ['other', 'classic'],
    ])('should save the layout %s as %s', async (layout, expected) => {
        const { body } = await post({ name: 'A', slug: 'a', layout });
        expect(body.layout).toBe(expected);
    });

    it.each([
        [true, true],
        ['true', false],
        [undefined, false],
    ])(
        'should save the search and facets option %j as %j',
        async (searchAndFacets, expected) => {
            const { body } = await post({
                name: 'A',
                slug: 'a',
                searchAndFacets,
            });
            expect(body.searchAndFacets).toBe(expected);
        },
    );

    it('should move the annotations of a page to its new slug', async () => {
        const { body } = await post({ name: 'A', slug: 'a' });
        await db
            .collection('annotation')
            .insertMany([
                { resourceUri: '/a' },
                { resourceUri: '/ab' },
                { resourceUri: '/' },
            ]);

        await putPage(
            createCtx({ name: 'A', slug: 'new-a' }),
            body._id.toString(),
        );

        expect(
            (await repositories.annotation.getAnnotatedResourceUris()).sort(),
        ).toEqual(['/', '/ab', '/new-a']);
    });

    it('should leave the annotations in place when the new slug is refused', async () => {
        const { body } = await post({ name: 'A', slug: 'a' });
        await post({ name: 'B', slug: 'b' });
        await db.collection('annotation').insertOne({ resourceUri: '/a' });

        await putPage(createCtx({ name: 'A', slug: 'b' }), body._id.toString());

        expect(
            await repositories.annotation.getAnnotatedResourceUris(),
        ).toEqual(['/a']);
    });

    it.each(['0123456789abcdef01234567', 'not-an-id'])(
        'should answer 404 on the unknown page %s',
        async (id) => {
            const ctx = createCtx({ name: 'B', slug: 'b' });
            await putPage(ctx, id);
            expect(ctx.status).toBe(404);

            const deleteCtx = createCtx();
            await deletePage(deleteCtx, id);
            expect(deleteCtx.status).toBe(404);
        },
    );

    it('should delete the fields of the page with it', async () => {
        const { body } = await post({ name: 'A', slug: 'a' });
        await db.collection('field').insertMany([
            { name: 'one', scope: 'page', pageId: body._id.toString() },
            { name: 'two', scope: 'page', pageId: body._id.toString() },
            { name: 'home', scope: 'dataset' },
        ]);

        await deletePage(createCtx(), body._id.toString());

        expect(await repositories.page.findAll()).toEqual([]);
        const left = await db.collection('field').find({}).toArray();
        expect(left.map(({ name }) => name)).toEqual(['home']);
    });
});
