import reducer, {
    defaultState,
    loadRemovedResourcePage,
    loadRemovedResourcePageSuccess,
    loadRemovedResourcePageError,
    restoreRessourceSuccess,
} from './index';

describe('removed resource reducer', () => {
    it('should initialize with correct state', () => {
        // @ts-expect-error TS2345
        const state = reducer(undefined, { type: '@@INIT' });
        expect(state).toEqual(defaultState);
    });

    it('should handle the LOAD_REMOVED_RESOURCE_PAGE action', () => {
        const state = reducer(undefined, loadRemovedResourcePage());
        expect(state).toEqual({
            ...state,
            loading: true,
        });
    });

    it('should handle the LOAD_REMOVED_RESOURCE_PAGE_SUCCESS action', () => {
        const action = loadRemovedResourcePageSuccess({
            resources: [{ foo: 'bar' }],
            page: 42,
            perPage: 25,
            total: 1000,
        });
        // @ts-expect-error TS2345
        const state = reducer({ loading: true, error: true }, action);
        expect(state).toEqual({
            error: false,
            loading: false,
            items: [{ foo: 'bar' }],
            currentPage: 42,
            perPage: 25,
            total: 1000,
        });
    });

    it('should handle the LOAD_REMOVED_RESOURCE_PAGE_ERROR action', () => {
        const state = reducer(
            // @ts-expect-error TS2345
            { loading: true },
            loadRemovedResourcePageError(new Error('foo')),
        );
        expect(state).toEqual({
            loading: false,
            error: 'foo',
        });
    });

    it('takes a restored resource out of the page and of the total', () => {
        const state = reducer(
            {
                ...defaultState,
                loading: true,
                items: [{ uri: 'a' }, { uri: 'b' }] as never[],
                total: 2,
            },
            restoreRessourceSuccess('a'),
        );
        expect(state.items).toEqual([{ uri: 'b' }]);
        expect(state.total).toBe(1);
        expect(state.loading).toBe(false);
    });
});
