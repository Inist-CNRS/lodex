import { call, put, select, takeEvery } from 'redux-saga/effects';

import {
    RESTORE_RESOURCE,
    loadRemovedResourcePage,
    restoreRessourceSuccess,
    restoreRessourceError,
} from '../index';
import { fromRemovedResources } from '../../selectors';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';
import fetchSaga from '@lodex/frontend-common/fetch/fetchSaga';

// @ts-expect-error TS7031
export function* handleRestoreResourceRequest({ payload: uri }) {
    // @ts-expect-error TS7057
    const request = yield select(fromUser.getRestoreResourceRequest, uri);
    const { error } = yield call(fetchSaga, request);

    if (error) {
        // @ts-expect-error TS7057
        return yield put(restoreRessourceError(error));
    }

    yield put(restoreRessourceSuccess(uri));

    // the next resources fill the page again; once it is empty, the one
    // before it is shown
    // @ts-expect-error TS7057
    const currentPage = yield select(
        fromRemovedResources.getRemovedResourceCurrentPage,
    );
    // @ts-expect-error TS7057
    const perPage = yield select(
        fromRemovedResources.getRemovedResourcePerPage,
    );
    // @ts-expect-error TS7057
    const total = yield select(fromRemovedResources.getRemovedResourceTotal);
    const lastPage = Math.max(0, Math.ceil(total / perPage) - 1);
    // @ts-expect-error TS7057
    return yield put(
        loadRemovedResourcePage({
            page: Math.min(currentPage, lastPage),
            perPage,
        }),
    );
}

export default function* () {
    // @ts-expect-error TS2769
    yield takeEvery(RESTORE_RESOURCE, handleRestoreResourceRequest);
}
