import { MongoClient, ObjectId, type Db } from 'mongodb';
import createAnnotationModel from '../../models/annotation';
import createFieldModel from '../../models/field';
import createPageModel from '../../models/page';
import { deletePage, duplicatePage, getPages, postPage, putPage } from './page';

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

    describe('duplicatePage', () => {
        const duplicate = async (id: string, body: unknown) => {
            const ctx = createCtx(body);
            await duplicatePage(ctx, id);
            return ctx;
        };

        it('should copy the page, hidden, with its fields and their links', async () => {
            const { body: source } = await post({
                name: 'Océans',
                slug: 'oceans',
                visible: true,
                layout: 'summary',
                searchAndFacets: true,
            });
            const pageId = source._id.toString();
            await db.collection('field').insertMany([
                { name: 'tit', scope: 'page', pageId, position: 3 },
                {
                    name: 'des',
                    scope: 'page',
                    pageId,
                    position: 4,
                    completes: 'tit',
                },
                {
                    name: 'all',
                    scope: 'page',
                    pageId,
                    position: 5,
                    composedOf: { isComposedOf: true, fields: ['tit', 'des'] },
                },
                {
                    name: 'cln',
                    scope: 'page',
                    pageId,
                    position: 6,
                    format: { name: 'fieldClone', args: { value: 'home' } },
                },
                { name: 'home', scope: 'dataset', position: 1 },
            ]);

            const ctx = await duplicate(pageId, { name: 'Copie de Océans' });

            expect(ctx.body).toEqual({
                _id: expect.any(ObjectId),
                name: 'Copie de Océans',
                slug: 'copie-de-oceans',
                visible: false,
                layout: 'summary',
                searchAndFacets: true,
            });
            const copies = await db
                .collection('field')
                .find({ pageId: ctx.body._id.toString() })
                .sort({ position: 1 })
                .toArray();
            const [tit, des, all, cln] = copies;
            expect(copies.map(({ position }) => position)).toEqual([
                3, 4, 5, 6,
            ]);
            expect(copies.map(({ name }) => name)).not.toContain('tit');
            expect(des.completes).toBe(tit.name);
            expect(all.composedOf.fields).toEqual([tit.name, des.name]);
            // a field of another scope stays the one cloned
            expect(cln.format.args.value).toBe('home');
            // the source keeps its fields
            expect(
                await db.collection('field').countDocuments({ pageId }),
            ).toBe(4);
        });

        it('should find a free slug', async () => {
            const { body: source } = await post({
                name: 'A',
                slug: 'copy-of-a',
            });
            const id = source._id.toString();

            expect((await duplicate(id, { name: 'Copy of A' })).body.slug).toBe(
                'copy-of-a-2',
            );
            expect((await duplicate(id, { name: 'Copy of A' })).body.slug).toBe(
                'copy-of-a-3',
            );
            expect((await duplicate(id, { name: 'Graph' })).body.slug).toBe(
                'page',
            );
        });

        it('should refuse an unknown page or a missing name', async () => {
            const { body: source } = await post({ name: 'A', slug: 'a' });

            const unknown = await duplicate(new ObjectId().toString(), {
                name: 'B',
            });
            expect(unknown.status).toBe(404);
            expect(unknown.body).toEqual({ error: 'page_not_found' });

            const unnamed = await duplicate(source._id.toString(), {});
            expect(unnamed.status).toBe(400);
            expect(await repositories.page.findAll()).toHaveLength(1);
        });
    });
});
