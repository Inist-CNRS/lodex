import { MongoClient } from 'mongodb';
import createPrecomputedModel from '../../models/precomputed';
import createConfigTenantModel from '../../models/configTenant';
import {
    appendAiSearchStep,
    enableAiSearch,
    updateAiSearchConfig,
} from './generationAiSearch';

describe('generationAiSearch', () => {
    let connection: any;
    let db: any;
    let ctx: any;

    beforeAll(async () => {
        connection = await MongoClient.connect(
            process.env.MONGODB_URI_FOR_TESTS as string,
            {},
        );
        db = connection.db();
    });
    afterAll(async () => {
        await connection.close();
    });
    beforeEach(async () => {
        await db.dropDatabase();
        ctx = {
            tenant: 'test',
            precomputed: await createPrecomputedModel(db),
            configTenantCollection: await createConfigTenantModel(db),
        };
    });

    const readConfig = () => ctx.configTenantCollection.findLast();

    describe('updateAiSearchConfig', () => {
        it('merges the patch and keeps the description', async () => {
            await ctx.configTenantCollection.create({
                aiSearch: {
                    enabled: false,
                    precomputedName: null,
                    description: { fr: 'texte' },
                },
            });
            await updateAiSearchConfig(ctx, { enabled: true });
            expect((await readConfig()).aiSearch).toEqual({
                enabled: true,
                precomputedName: null,
                description: { fr: 'texte' },
            });
        });
    });

    describe('enableAiSearch', () => {
        it('enables it, keeps the description and adds the menu item once', async () => {
            await ctx.configTenantCollection.create({
                aiSearch: {
                    enabled: false,
                    precomputedName: null,
                    description: { fr: 'texte' },
                },
                front: { menu: [{ role: 'home' }] },
            });
            await enableAiSearch(ctx, 'Recherche IA');
            await enableAiSearch(ctx, 'Recherche IA');
            const config = await readConfig();
            expect(config.aiSearch).toEqual({
                enabled: true,
                precomputedName: 'Recherche IA',
                description: { fr: 'texte' },
            });
            expect(
                config.front.menu.filter((i: any) => i.role === 'ai-search'),
            ).toHaveLength(1);
        });
    });

    describe('appendAiSearchStep', () => {
        const step = (name: string, targetId: string, position: number) => ({
            name,
            type: 'precomputed' as const,
            targetId,
            position,
            attempts: 0,
        });

        const setup = async (aiSearch: any) => {
            const ai = await ctx.precomputed.create({
                name: 'Recherche IA',
                webServiceUrl: 'ezs:/precomputed/vectors',
                sourceColumns: ['title'],
                status: '',
                createdAt: new Date(),
            });
            await ctx.configTenantCollection.create({ aiSearch });
            return [
                step('a', 'a', 0),
                step('Recherche IA', ai._id.toString(), 1),
                step('b', 'b', 2),
            ];
        };

        it('moves the AI search step to the end', async () => {
            const steps = await setup({
                enabled: true,
                precomputedName: 'Recherche IA',
            });
            const result = await appendAiSearchStep(ctx, steps);
            expect(result.map(({ name }) => name)).toEqual([
                'a',
                'b',
                'Recherche IA',
            ]);
            expect(result[2]).toMatchObject({ position: 3, role: 'aiSearch' });
        });

        it('appends the AI search step last when no step targets it', async () => {
            const [a, , b] = await setup({
                enabled: true,
                precomputedName: 'Recherche IA',
            });
            const ai = await ctx.precomputed.findOne({ name: 'Recherche IA' });
            const result = await appendAiSearchStep(ctx, [a, b]);
            expect(result.map(({ name }) => name)).toEqual([
                'a',
                'b',
                'Recherche IA',
            ]);
            expect(result[2]).toEqual({
                name: 'Recherche IA',
                type: 'precomputed',
                targetId: ai._id.toString(),
                attempts: 0,
                position: 3,
                role: 'aiSearch',
            });
        });

        it('leaves the steps when the AI search is disabled', async () => {
            const steps = await setup({
                enabled: false,
                precomputedName: 'Recherche IA',
            });
            expect(await appendAiSearchStep(ctx, steps)).toBe(steps);
        });

        it('leaves the steps when the precomputed is missing', async () => {
            const steps = await setup({
                enabled: true,
                precomputedName: 'Gone',
            });
            expect(await appendAiSearchStep(ctx, steps)).toBe(steps);
        });
    });
});
