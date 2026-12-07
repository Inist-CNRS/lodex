import { runSaga } from 'redux-saga';

import fetchSaga from '@lodex/frontend-common/fetch/fetchSaga';
import reducer, {
    defaultState,
    loadRemovedResourcePage,
    restoreRessource,
    restoreRessourceError,
    restoreRessourceSuccess,
} from '../index';
import { handleRestoreResourceRequest } from './restoreResource';

jest.mock('@lodex/frontend-common/fetch/fetchSaga', () => jest.fn());

const mockedFetch = fetchSaga as unknown as jest.Mock;

// the saga against the real reducer, as in the app
const restore = async (
    removedResources: Partial<typeof defaultState> & { perPage?: number },
    result: { error?: string } = {},
) => {
    mockedFetch.mockReturnValue(result);
    let state = {
        user: { token: 'token' },
        removedResources: reducer(
            { ...defaultState, ...removedResources },
            restoreRessource('an_uri'),
        ),
    };
    const dispatched: { type: string; payload?: unknown }[] = [];
    await runSaga(
        {
            dispatch: (action: { type: string; payload?: unknown }) => {
                dispatched.push(action);
                state = {
                    ...state,
                    removedResources: reducer(
                        state.removedResources,
                        // @ts-expect-error TS2345
                        action,
                    ),
                };
            },
            getState: () => state,
        },
        handleRestoreResourceRequest,
        { payload: 'an_uri' },
    ).toPromise();
    return dispatched;
};

describe('handleRestoreResourceRequest', () => {
    beforeEach(() => mockedFetch.mockReset());

    it('restores the resource, then reloads the page to fill it again', async () => {
        const dispatched = await restore({
            currentPage: 0,
            perPage: 10,
            total: 14,
            items: [{ uri: 'an_uri' }] as never[],
        });

        expect(mockedFetch).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'PUT' }),
        );
        expect(dispatched).toEqual([
            restoreRessourceSuccess('an_uri'),
            loadRemovedResourcePage({ page: 0, perPage: 10 }),
        ]);
    });

    it('goes back a page when the restored one was the last of its page', async () => {
        const dispatched = await restore({
            currentPage: 1,
            perPage: 10,
            total: 11,
            items: [{ uri: 'an_uri' }] as never[],
        });

        expect(dispatched[1]).toEqual(
            loadRemovedResourcePage({ page: 0, perPage: 10 }),
        );
    });

    it('stores the error and reloads nothing when the restore fails', async () => {
        const dispatched = await restore(
            { currentPage: 0, perPage: 10, total: 1 },
            { error: 'foo' },
        );

        expect(dispatched).toEqual([restoreRessourceError('foo')]);
    });
});
