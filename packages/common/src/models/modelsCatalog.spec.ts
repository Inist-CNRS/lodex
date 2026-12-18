import fs from 'fs';
import path from 'path';
import tar from 'tar-stream';
import { isVectorPrecomputed } from '../aiSearch';
import { Overview } from '../overview';
import { catalogModelSchema, offersAiSearch } from './modelCatalog';

const MODELS_DIR = path.resolve(__dirname, '../../../../src/app/custom/models');
const CATALOG_PATH = path.join(MODELS_DIR, 'models-catalog.json');
const REPO_MODELS_URL =
    'https://raw.githubusercontent.com/Inist-CNRS/lodex/marmelab/src/app/custom/models/';

describe('models catalog', () => {
    const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    // the models whose archive is committed here, with its path
    const repoArchives = catalog
        .filter(
            ({ url }: { url: string }) =>
                url.startsWith(REPO_MODELS_URL) && url.endsWith('.tar'),
        )
        .map(({ url, ...model }: { url: string }) => ({
            ...model,
            file: path.join(MODELS_DIR, url.slice(REPO_MODELS_URL.length)),
        }));

    it('should be a valid JSON array', () => {
        expect(Array.isArray(catalog)).toBe(true);
    });

    // getDisplayableModels silently skips invalid entries at runtime,
    // so make sure the models we ship ourselves are valid
    it('should only contain valid models', () => {
        catalog.forEach((model: unknown) => {
            expect(catalogModelSchema.safeParse(model).success).toBe(true);
        });
    });

    // A url pointing to this repository must match an archive committed here
    it('should find every repository-hosted archive in the models folder', () => {
        catalog
            .filter(({ url }: { url: string }) =>
                url.startsWith(REPO_MODELS_URL),
            )
            .forEach(({ url }: { url: string }) => {
                const file = url.slice(REPO_MODELS_URL.length);
                expect(fs.existsSync(path.join(MODELS_DIR, file))).toBe(true);
            });
    });

    // The vectors precomputed of a model is the only one the AI search can
    // search: the catalog flags it with "aiSearch": true, for the wizard to
    // offer the AI search. A missing flag would silently drop it.
    it('should flag the vectors precomputed of each archive, and only it', async () => {
        const steps = repoArchives.map(
            async ({
                id,
                file,
                launchOrder = [],
            }: {
                id: string;
                file: string;
                launchOrder?: LaunchStep[];
            }) => {
                const vectors = await readVectorPrecomputedNames(file);
                return launchOrder
                    .filter(({ type }) => type === 'precomputed')
                    .map(({ name, aiSearch }) => ({
                        model: id,
                        step: name,
                        flagged: aiSearch === true,
                        vectors: vectors.has(name),
                    }));
            },
        );

        const mismatches = (await Promise.all(steps))
            .flat()
            .filter(({ flagged, vectors }) => flagged !== vectors);

        expect(mismatches).toEqual([]);
    });

    // Without resource title the site cannot be published, and with two the
    // title shown would be either of them
    it('should give every archive one resource title', async () => {
        const models = await Promise.all(
            repoArchives.map(
                async ({ id, file }: { id: string; file: string }) => ({
                    id,
                    titles: await readResourceTitleFieldNames(file),
                }),
            ),
        );

        expect(models.length).toBeGreaterThan(0);
        expect(models.filter(({ titles }) => titles.length !== 1)).toEqual([]);
    });
});

type LaunchStep = { name: string; type: string; aiSearch?: unknown };

// The JSON entries of a model archive whose path matches
const readArchiveJsons = (file: string, entry: RegExp) =>
    new Promise<any[]>((resolve, reject) => {
        const jsons: any[] = [];
        const extract = tar.extract();
        extract.on('entry', (header, stream, next) => {
            if (!entry.test(header.name)) {
                stream.on('end', next).resume();
                return;
            }
            const chunks: Buffer[] = [];
            stream.on('data', (chunk: Buffer) => chunks.push(chunk));
            stream.on('end', () => {
                jsons.push(JSON.parse(Buffer.concat(chunks).toString('utf8')));
                next();
            });
        });
        extract.on('finish', () => resolve(jsons));
        extract.on('error', reject);
        fs.createReadStream(file).on('error', reject).pipe(extract);
    });

// Names of the precomputed of a model archive that run the vectors script
const readVectorPrecomputedNames = async (file: string) =>
    new Set<string>(
        (await readArchiveJsons(file, /^dataset\/precomputed\/[^/]+\.json$/))
            .filter(isVectorPrecomputed)
            .map(({ name }) => name),
    );

// Names of the fields of a model archive that are the resource title
const readResourceTitleFieldNames = async (file: string) =>
    (await readArchiveJsons(file, /^dataset\/field\/[^/]+\.json$/))
        .filter(({ overview }) => overview === Overview.RESOURCE_TITLE)
        .map(({ name }) => name as string);

describe('catalog model AI search step', () => {
    const validModel = {
        id: 'demo',
        url: 'https://example.org/demo.tar',
        loader: 'csv',
        importTypes: ['file'],
    };
    const enrichment = { name: 'e', type: 'enrichment', position: 1 };
    const vectors = {
        name: 'Recherche IA',
        type: 'precomputed',
        position: 2,
        aiSearch: true,
    };

    it('keeps the flag of a single precomputed step', () => {
        const parsed = catalogModelSchema.parse({
            ...validModel,
            launchOrder: [enrichment, vectors],
        });
        expect(parsed.launchOrder).toEqual([enrichment, vectors]);
        expect(offersAiSearch(parsed)).toBe(true);
    });

    it.each([
        [
            'an enrichment',
            [
                { ...enrichment, aiSearch: true },
                { ...vectors, aiSearch: false },
            ],
        ],
        ['two steps', [vectors, { ...vectors, name: 'other', position: 3 }]],
    ])('drops the flags on %s but keeps the model', (_, launchOrder) => {
        const result = catalogModelSchema.safeParse({
            ...validModel,
            launchOrder,
        });
        expect(result.success).toBe(true);
        expect(
            result.data?.launchOrder?.some((step) => 'aiSearch' in step),
        ).toBe(false);
        expect(offersAiSearch(result.data)).toBe(false);
    });

    it('keeps a single flag next to steps flagged false', () => {
        const parsed = catalogModelSchema.parse({
            ...validModel,
            launchOrder: [{ ...enrichment, aiSearch: false }, vectors],
        });
        expect(parsed.launchOrder).toEqual([enrichment, vectors]);
        expect(offersAiSearch(parsed)).toBe(true);
    });

    it.each(['true', 1, null])(
        'ignores a flag that is not a boolean but keeps the model: %j',
        (aiSearch) => {
            const result = catalogModelSchema.safeParse({
                ...validModel,
                launchOrder: [{ ...vectors, aiSearch }],
            });
            expect(result.success).toBe(true);
            expect(offersAiSearch(result.data)).toBe(false);
        },
    );

    it('offers no AI search when launchEnrichments is false', () => {
        const parsed = catalogModelSchema.parse({
            ...validModel,
            launchEnrichments: false,
            launchOrder: [vectors],
        });
        expect(parsed.launchOrder).toEqual([]);
        expect(offersAiSearch(parsed)).toBe(false);
    });

    it('offers no AI search without a flagged step', () => {
        expect(offersAiSearch(undefined)).toBe(false);
        expect(offersAiSearch({})).toBe(false);
        expect(
            offersAiSearch({
                launchOrder: [{ name: 'e', type: 'enrichment', position: 1 }],
            }),
        ).toBe(false);
    });
});
