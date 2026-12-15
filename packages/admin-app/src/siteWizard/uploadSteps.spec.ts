import type { CatalogModel, SiteModelLaunchView } from '@lodex/common';
import { getDataAddUploadView, getUploadView } from './uploadSteps';

const waiting = (
    name: string,
    type: 'enrichment' | 'precomputed',
    position: number,
) => ({ name, type, position, state: 'waiting' });

describe('getUploadView', () => {
    const siteInfo = { siteName: '', siteDescription: '', autoPublish: false };

    it('shows the launch steps of the model, waiting', () => {
        const view = getUploadView(
            {
                id: 'theses-fr',
                launchOrder: [
                    { name: 'xml', type: 'enrichment', position: 2 },
                    { name: 'cluster', type: 'precomputed', position: 1 },
                ],
            } as CatalogModel,
            siteInfo,
        );
        expect(view.steps).toEqual([
            waiting('xml', 'enrichment', 2),
            waiting('cluster', 'precomputed', 1),
        ]);
    });

    const searchable = {
        id: 'theses-fr',
        launchOrder: [
            { name: 'xml', type: 'enrichment', position: 2 },
            { name: 'ai', type: 'precomputed', position: 1, aiSearch: true },
        ],
    } as CatalogModel;

    it('plans the AI search step of the model, at its position', () => {
        const view = getUploadView(searchable, { ...siteInfo, aiSearch: true });
        expect(view.steps).toEqual([
            waiting('xml', 'enrichment', 2),
            { ...waiting('ai', 'precomputed', 1), role: 'aiSearch' },
        ]);
        expect(view.launch?.enrichment.total).toBe(1);
        expect(view.launch?.precomputed.total).toBe(1);
    });

    it('leaves the AI search step of the model out when not asked', () => {
        const view = getUploadView(searchable, {
            ...siteInfo,
            aiSearch: false,
        });
        expect(view.steps).toEqual([waiting('xml', 'enrichment', 2)]);
        expect(view.launch?.precomputed.total).toBe(0);
    });

    it('plans no AI search step without launch order', () => {
        const view = getUploadView({ id: 'openalex' } as CatalogModel, {
            ...siteInfo,
            aiSearch: true,
        });
        expect(view.steps).toEqual([]);
        expect(view.launch).toBeNull();
    });

    it('has no launch steps for a model without launch order', () => {
        const view = getUploadView(
            { id: 'openalex' } as CatalogModel,
            siteInfo,
        );
        expect(view.steps).toEqual([]);
    });
});

describe('getDataAddUploadView', () => {
    it('estimates the steps to relaunch', () => {
        const view = getDataAddUploadView(
            {
                enrichment: 3,
                precomputed: 0,
                steps: [
                    { name: 'c', type: 'enrichment', position: 3 },
                    { name: 'a', type: 'enrichment', position: 1 },
                    { name: 'b', type: 'enrichment', position: 2 },
                ],
            },
            { relaunch: true, autoPublish: false },
        );
        expect(view.kind).toBe('addData');
        expect(view.phase).toBe('data');
        expect(view.status).toBe('running');
        expect(view.launch?.enrichment.total).toBe(3);
        expect(view.launch?.precomputed.total).toBe(0);
        expect(view.steps).toEqual([
            waiting('c', 'enrichment', 3),
            waiting('a', 'enrichment', 1),
            waiting('b', 'enrichment', 2),
        ]);
        expect(view.publication).toBeUndefined();
    });

    it('has no launch steps when the API does not send them', () => {
        const view = getDataAddUploadView(
            {
                enrichment: 1,
                precomputed: 0,
            } as SiteModelLaunchView,
            { relaunch: true, autoPublish: false },
        );
        expect(view.steps).toEqual([]);
    });

    it('has no launch step without relaunch', () => {
        const view = getDataAddUploadView(
            {
                enrichment: 1,
                precomputed: 0,
                steps: [{ name: 'a', type: 'enrichment', position: 1 }],
            },
            { relaunch: false, autoPublish: false },
        );
        expect(view.launch).toBeNull();
        expect(view.steps).toEqual([]);
    });

    it('has no launch step when there is nothing to relaunch', () => {
        const view = getDataAddUploadView(
            { enrichment: 0, precomputed: 0, steps: [] },
            { relaunch: true, autoPublish: false },
        );
        expect(view.launch).toBeNull();
    });

    it('shows the launch step without counts when they are unknown', () => {
        const view = getDataAddUploadView(null, {
            relaunch: true,
            autoPublish: false,
        });
        expect(view.launch).toEqual({
            enrichment: { done: 0, error: 0, total: 0 },
            precomputed: { done: 0, error: 0, total: 0 },
        });
    });

    it('has no launch step without relaunch when the counts are unknown', () => {
        const view = getDataAddUploadView(null, {
            relaunch: false,
            autoPublish: false,
        });
        expect(view.launch).toBeNull();
    });

    it('waits to publish with autoPublish', () => {
        const view = getDataAddUploadView(
            { enrichment: 0, precomputed: 0, steps: [] },
            { relaunch: false, autoPublish: true },
        );
        expect(view.publication).toEqual({ state: 'waiting' });
    });
});
