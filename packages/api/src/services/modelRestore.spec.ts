import { PassThrough } from 'stream';
import { ObjectId } from 'mongodb';
import { exportFields } from '../controller/api/field';
import mongoClient, { closeDb } from './mongoClient';
import { restoreFields } from './modelRestore';
import repositoryMiddleware from './repositoryMiddleware';

// the workers start the queues
jest.mock('../workers/tools', () => ({ dropJobs: jest.fn() }));
jest.mock('../workers/enricher', () => ({ ENRICHER: 'enricher' }));
jest.mock('../workers/precomputer', () => ({ PRECOMPUTER: 'precomputer' }));

const tenant = 'model_restore';

describe('export then restoration of a model', () => {
    let ctx: any;

    beforeEach(async () => {
        ctx = { tenant, set: jest.fn() };
        await repositoryMiddleware(ctx, async () => {});
        await ctx.page.deleteMany({});
        await ctx.field.deleteMany({});
    });

    afterAll(async () => {
        const db = await mongoClient(tenant);
        await db.dropDatabase();
        await closeDb(tenant);
    });

    const exportModel = async () => {
        await exportFields(ctx);
        const archive: any = ctx.body.pipe(new PassThrough());
        archive.filename = 'model.tar';
        return archive;
    };

    it('should restore the pages with their fields', async () => {
        const page = await ctx.page.create({
            name: 'Animaux',
            slug: 'animaux',
            visible: true,
        });
        await ctx.field.create(
            { scope: 'page', pageId: page._id.toString(), position: 1 },
            'fish',
        );
        const archive = await exportModel();
        await ctx.page.deleteMany({});

        await restoreFields(archive, ctx);

        const [restored] = await ctx.page.findAll();
        expect(restored).toEqual(page);
        expect(restored._id).toBeInstanceOf(ObjectId);
        const field = await ctx.field.findOneByName('fish');
        expect(field.pageId).toBe(restored._id.toString());
    });

    it('should leave no page when the archive has none', async () => {
        const archive = await exportModel();
        await ctx.page.create({ name: 'Old', slug: 'old', visible: true });

        await restoreFields(archive, ctx);

        expect(await ctx.page.findAll()).toEqual([]);
    });
});
