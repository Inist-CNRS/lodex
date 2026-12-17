import {
    getResourcesLimit,
    toLoadMoreMode,
    toMaxResources,
} from './resourcesLimit';

describe('toMaxResources', () => {
    it.each([
        [20, 20],
        ['20', 20],
    ])('reads %p', (value, expected) => {
        expect(toMaxResources(value)).toBe(expected);
    });

    it.each([0, -3, 1.5, null, undefined, '', 'abc'])('ignores %p', (value) => {
        expect(toMaxResources(value)).toBeUndefined();
    });
});

describe('getResourcesLimit', () => {
    const base = {
        total: 50,
        received: 6,
        isSimilarityMode: false,
        allowToLoadMore: true,
    };

    it('caps the total', () => {
        expect(getResourcesLimit({ ...base, maxResources: 20 })).toBe(20);
    });

    it('keeps a smaller total', () => {
        expect(getResourcesLimit({ ...base, total: 8, maxResources: 20 })).toBe(
            8,
        );
    });

    it('has no limit without a valid max', () => {
        expect(getResourcesLimit({ ...base, maxResources: 0 })).toBe(50);
    });

    it('ignores the max without load more', () => {
        expect(
            getResourcesLimit({
                ...base,
                allowToLoadMore: false,
                maxResources: 20,
            }),
        ).toBe(50);
    });

    it('counts what was received without a usable total', () => {
        expect(
            getResourcesLimit({ ...base, total: undefined, maxResources: 0 }),
        ).toBe(6);
    });

    it('counts what was received when the total is smaller', () => {
        expect(getResourcesLimit({ ...base, total: 2, maxResources: 0 })).toBe(
            6,
        );
    });

    it('reads a total sent as a string', () => {
        expect(
            getResourcesLimit({
                ...base,
                total: '42' as unknown as number,
                maxResources: 0,
            }),
        ).toBe(42);
    });

    it('counts what was received with a null total', () => {
        expect(
            getResourcesLimit({
                ...base,
                total: null as unknown as number,
                maxResources: 0,
            }),
        ).toBe(6);
    });

    it('applies the max in similarity mode without load more', () => {
        expect(
            getResourcesLimit({
                ...base,
                received: 50,
                isSimilarityMode: true,
                allowToLoadMore: false,
                maxResources: 20,
            }),
        ).toBe(20);
    });
});

describe('toLoadMoreMode', () => {
    it('keeps the saved mode when more can be loaded', () => {
        expect(toLoadMoreMode(true, 'sidePanel')).toBe('sidePanel');
    });

    it('shows the button for a format saved before the modes', () => {
        expect(toLoadMoreMode(true, undefined)).toBe('button');
    });

    it('shows the button when nothing more can be loaded', () => {
        expect(toLoadMoreMode(false, 'infiniteScroll')).toBe('button');
    });
});
