import { getSiteModelLaunchView, getSiteModelView } from './siteModel';
import { findCatalogModel } from './catalogModel';
import { readDataAddSteps } from './siteGeneration/wizardGeneration';

jest.mock('./catalogModel', () => ({ findCatalogModel: jest.fn() }));
jest.mock('./siteGeneration/wizardGeneration', () => ({
    readDataAddSteps: jest.fn(),
}));

describe('getSiteModelView', () => {
    const forget = jest.fn();
    const findCurrent = jest.fn();
    const ctx: any = {
        siteModel: { findCurrent, forget },
        catalogModels: ['models'],
        availableLoaders: ['csv'],
    };

    beforeEach(() => {
        jest.resetAllMocks();
    });

    it('returns null when the site has no remembered model', async () => {
        findCurrent.mockResolvedValue(null);
        expect(await getSiteModelView(ctx)).toBeNull();
    });

    it('returns null without forgetting when the model left the catalog', async () => {
        findCurrent.mockResolvedValue({ modelId: 'gone' });
        (findCatalogModel as jest.Mock).mockReturnValue(null);
        expect(await getSiteModelView(ctx)).toBeNull();
        expect(findCatalogModel).toHaveBeenCalledWith(['models'], 'gone', [
            'csv',
        ]);
        expect(forget).not.toHaveBeenCalled();
    });

    it('returns the model id without reading the launch steps', async () => {
        findCurrent.mockResolvedValue({ modelId: 'm' });
        (findCatalogModel as jest.Mock).mockReturnValue({ id: 'm' });
        expect(await getSiteModelView(ctx)).toEqual({ modelId: 'm' });
        expect(readDataAddSteps).not.toHaveBeenCalled();
    });
});

describe('getSiteModelLaunchView', () => {
    const findCurrent = jest.fn();
    const ctx: any = {
        siteModel: { findCurrent },
        catalogModels: ['models'],
        availableLoaders: ['csv'],
    };

    beforeEach(() => {
        jest.resetAllMocks();
    });

    it('returns null when the site has no remembered model', async () => {
        findCurrent.mockResolvedValue(null);
        expect(await getSiteModelLaunchView(ctx)).toBeNull();
        expect(readDataAddSteps).not.toHaveBeenCalled();
    });

    it('returns null when the model left the catalog', async () => {
        findCurrent.mockResolvedValue({ modelId: 'gone' });
        (findCatalogModel as jest.Mock).mockReturnValue(null);
        expect(await getSiteModelLaunchView(ctx)).toBeNull();
        expect(readDataAddSteps).not.toHaveBeenCalled();
    });

    it('counts the launch steps by type', async () => {
        findCurrent.mockResolvedValue({ modelId: 'm' });
        (findCatalogModel as jest.Mock).mockReturnValue({
            id: 'm',
            launchOrder: [],
        });
        (readDataAddSteps as jest.Mock).mockResolvedValue([
            {
                name: 'p',
                type: 'precomputed',
                position: 1,
                targetId: 't1',
                attempts: 0,
            },
            {
                name: 'e1',
                type: 'enrichment',
                position: 2,
                targetId: 't2',
                attempts: 0,
            },
            {
                name: 'e2',
                type: 'enrichment',
                position: 3,
                targetId: 't3',
                attempts: 0,
            },
        ]);
        expect(await getSiteModelLaunchView(ctx)).toEqual({
            enrichment: 2,
            precomputed: 1,
            // only what the admin shows
            steps: [
                { name: 'p', type: 'precomputed', position: 1 },
                { name: 'e1', type: 'enrichment', position: 2 },
                { name: 'e2', type: 'enrichment', position: 3 },
            ],
        });
        expect(readDataAddSteps).toHaveBeenCalledWith(ctx, []);
    });

    it('offers the relaunch with the AI search step only', async () => {
        findCurrent.mockResolvedValue({ modelId: 'm' });
        (findCatalogModel as jest.Mock).mockReturnValue({ id: 'm' });
        (readDataAddSteps as jest.Mock).mockResolvedValue([
            {
                name: 'ai',
                type: 'precomputed',
                position: 1,
                role: 'aiSearch',
                targetId: 't',
                attempts: 0,
            },
        ]);
        expect(await getSiteModelLaunchView(ctx)).toEqual({
            enrichment: 0,
            precomputed: 1,
            steps: [
                {
                    name: 'ai',
                    type: 'precomputed',
                    position: 1,
                    role: 'aiSearch',
                },
            ],
        });
    });

    it('counts zero when there is no step', async () => {
        findCurrent.mockResolvedValue({ modelId: 'm' });
        (findCatalogModel as jest.Mock).mockReturnValue({ id: 'm' });
        (readDataAddSteps as jest.Mock).mockResolvedValue([]);
        expect(await getSiteModelLaunchView(ctx)).toEqual({
            enrichment: 0,
            precomputed: 0,
            steps: [],
        });
    });
});
