import reducer, {
    getParsedExcerptColumns,
    hasUploadedFile,
    loadParsingResult,
    loadParsingResultError,
    loadParsingResultSuccess,
    reloadParsingResult,
    cancelReload,
    type ParsingState,
} from './index';

describe('parsing reducer', () => {
    const defaultState: ParsingState = {
        allowUpload: true,
        error: false,
        excerptLines: [],
        initialized: false,
        loading: false,
        parsing: false,
        precomputed: [],
        showAddFromColumn: false,
        totalLoadedLines: 0,
        totalParsedLines: 0,
    };
    it('should initialize with correct state', () => {
        // @ts-expect-error TS2345
        const state = reducer(undefined, { type: '@@INIT' });
        expect(state).toEqual(defaultState);
    });

    it('should handle the LOAD_PARSING_RESULT action', () => {
        const state = reducer(undefined, loadParsingResult());
        expect(state).toEqual({
            ...state,
            loading: true,
        });
    });

    it('should hide the upload form on the first LOAD_PARSING_RESULT, until the data is known', () => {
        const state = reducer(defaultState, loadParsingResult());
        expect(state.allowUpload).toBe(false);
    });

    it('should not change allowUpload when reloading to avoid switching screens', () => {
        const state = reducer(
            { ...defaultState, initialized: true, allowUpload: true },
            loadParsingResult(),
        );
        expect(state.allowUpload).toBe(true);
    });

    it('should handle the LOAD_PARSING_RESULT_ERROR action', () => {
        const state = reducer(
            { ...defaultState, loading: true },
            loadParsingResultError('foo'),
        );
        expect(state).toEqual({
            ...defaultState,
            loading: false,
            initialized: true,
            allowUpload: true,
            error: 'foo',
        });
    });

    it('should keep the data screen when a reload fails on a dataset with data', () => {
        const loaded = reducer(
            defaultState,
            loadParsingResultSuccess({ totalLoadedLines: 10 }),
        );
        const state = reducer(
            reducer(loaded, loadParsingResult()),
            loadParsingResultError('foo'),
        );
        expect(state.allowUpload).toBe(false);
        expect(state.error).toBe('foo');
    });

    it('should handle the LOAD_PARSING_RESULT_SUCCESS action', () => {
        const state = reducer(
            { ...defaultState, loading: true },
            loadParsingResultSuccess({ parsing: true }),
        );
        expect(state).toEqual({
            ...defaultState,
            allowUpload: false,
            loading: false,
            initialized: true,
            parsing: true,
        });
    });

    it('should handle the RELOAD_PARSING_RESULT action', () => {
        const state = reducer(
            { ...defaultState, allowUpload: false },
            reloadParsingResult(),
        );
        expect(state).toEqual({
            ...defaultState,
            allowUpload: true,
        });
    });

    it('should handle the CANCEL_RELOAD action', () => {
        const state = reducer(
            { ...defaultState, allowUpload: true },
            cancelReload(),
        );
        expect(state).toEqual({
            ...defaultState,
            allowUpload: false,
        });
    });

    describe('getParsedExcerptColumns', () => {
        it('should return an empty array if no excerptLines in state', () => {
            expect(
                getParsedExcerptColumns({ ...defaultState, excerptLines: [] }),
            ).toEqual([]);
        });

        it('should return a list of columns from excerptLines', () => {
            expect(
                getParsedExcerptColumns({
                    ...defaultState,
                    excerptLines: [
                        {
                            key1: 'key1_value',
                            key2: 'key2_value',
                            key3: 'key3_value',
                        },
                    ],
                }),
            ).toEqual(['key1', 'key2', 'key3']);
        });

        it('should include columns missing from the first line', () => {
            expect(
                getParsedExcerptColumns({
                    ...defaultState,
                    excerptLines: [
                        { _id: '1', key1: 'a', key2: 'b' },
                        { _id: '2', key1: 'c', key3: 'd' },
                    ],
                }),
            ).toEqual(['key1', 'key2', 'key3']);
        });
    });

    describe('hasUploadedFile', () => {
        it('should return true if totalLoadedLines is truthy', () => {
            expect(
                hasUploadedFile({ ...defaultState, totalLoadedLines: 100 }),
            ).toBe(true);
        });

        it('should return true if totalLoadedLines is falsy', () => {
            expect(
                hasUploadedFile({ ...defaultState, totalLoadedLines: 0 }),
            ).toBe(false);
        });
    });
});
