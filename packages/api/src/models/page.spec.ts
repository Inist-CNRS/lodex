import { MongoClient, type Db } from 'mongodb';
import createFieldModel from './field';
import createPageModel from './page';

describe('page model', () => {
    let connection: MongoClient;
    let db: Db;
    let page: Awaited<ReturnType<typeof createPageModel>>;

    beforeAll(async () => {
        connection = await MongoClient.connect(
            process.env.MONGODB_URI_FOR_TESTS as string,
        );
        db = connection.db();
        page = await createPageModel(db);
    });

    afterAll(async () => {
        await connection.close();
    });

    beforeEach(async () => {
        await db.collection('page').deleteMany({});
        await db.collection('field').deleteMany({});
    });

    it('should refuse two pages with the same slug', async () => {
        await page.create({ name: 'A', slug: 'a', visible: false });
        await expect(
            page.create({ name: 'Other', slug: 'a', visible: false }),
        ).rejects.toMatchObject({ code: 11000 });
    });

    it('should only find the visible pages', async () => {
        await page.create({ name: 'A', slug: 'a', visible: false });
        await page.create({ name: 'B', slug: 'b', visible: true });

        expect((await page.findVisible()).map(({ slug }) => slug)).toEqual([
            'b',
        ]);
        expect(await page.findAll()).toHaveLength(2);
    });

    it('should update then delete a page', async () => {
        const { _id } = await page.create({
            name: 'A',
            slug: 'a',
            visible: false,
        });
        const id = _id.toString();

        expect(
            await page.update(id, { name: 'B', slug: 'b', visible: true }),
        ).toMatchObject({ name: 'B', slug: 'b', visible: true });

        await page.delete(id);
        expect(await page.findAll()).toEqual([]);
        expect(
            await page.update(id, { name: 'B', slug: 'b', visible: true }),
        ).toBeNull();
    });

    it('should remove every field of a page, and only them', async () => {
        const field = await createFieldModel(db);
        await db.collection('field').insertMany([
            { name: 'one', scope: 'page', pageId: 'p1' },
            { name: 'two', scope: 'page', pageId: 'p1' },
            { name: 'three', scope: 'page', pageId: 'p1' },
            { name: 'other', scope: 'page', pageId: 'p2' },
            { name: 'home', scope: 'dataset' },
        ]);

        await field.removeByPage('p1');

        const left = await db.collection('field').find({}).toArray();
        expect(left.map(({ name }) => name)).toEqual(['other', 'home']);
    });
});
