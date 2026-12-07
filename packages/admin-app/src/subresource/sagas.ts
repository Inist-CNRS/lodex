import {
    call,
    put,
    select,
    takeEvery,
    takeLatest,
    fork,
} from 'redux-saga/effects';

import {
    LOAD_SUBRESOURCES,
    CREATE_SUBRESOURCE,
    loadSubresourcesSuccess,
    loadSubresourcesError,
    loadSubresources,
    UPDATE_SUBRESOURCE,
    DELETE_SUBRESOURCE,
    createSubresourceOptimistic,
    updateSubresourceOptimistic,
    deleteSubresourceOptimistic,
    type SubResource,
} from './index';
import { getSubresourceFieldBody } from './subresourceSetup';

import { fromFields, fromUser } from '@lodex/frontend-common/sharedSelectors';
import fetchSaga from '@lodex/frontend-common/fetch/fetchSaga';
import { Overview } from '@lodex/common';
import { loadField } from '@lodex/frontend-common/fields/reducer';
import { loadPublication } from '../publication';
import { publish } from '../publish';
import { fromConfigTenant, fromPublication } from '../selectors';
import { IMPORT_FIELDS_SUCCESS } from '../import';

export function* handleLoadSubresourcesRequest() {
    // @ts-expect-error TS7057
    const request = yield select(fromUser.getLoadSubresourcesRequest);
    const { error, response } = yield call(fetchSaga, request);

    if (error) {
        // @ts-expect-error TS7057
        return yield put(loadSubresourcesError(error));
    }

    // @ts-expect-error TS7057
    return yield put(loadSubresourcesSuccess(response));
}

export type CreateSubresourcePayload = {
    resource: Omit<SubResource, '_id'>;
    // keys of the subresource items, one field each, in this order
    fields?: string[];
    // one of fields, the title of the subresource pages
    titleField?: string | null;
    onDone(result: {
        id: string;
        missingFields: string[];
        titleMissing: boolean;
    }): void;
    onError(error: Error): void;
};

// The subresource, then its fields one by one, then its page title. Stops at
// the first failure: what was created is valid on its own
export function* handleCreateSubresource({
    payload: { resource, fields = [], titleField = null, onDone, onError },
}: {
    payload: CreateSubresourcePayload;
}): Generator<any, void, any> {
    const request = yield select(
        fromUser.getCreateSubresourceRequest,
        resource,
    );
    const { error, response: subresource } = yield call(fetchSaga, request);
    if (error) {
        onError(error);
        return;
    }
    yield put(createSubresourceOptimistic(subresource));

    // after the fields of the model: a field created at a taken position
    // shifts every field from there
    const modelFields: { position?: number }[] = yield select(
        fromFields.getFields,
    );
    const firstPosition =
        Math.max(-1, ...modelFields.map(({ position = 0 }) => position)) + 1;

    const createdIds: Record<string, string> = {};
    let missingFields: string[] = [];
    for (const [position, key] of fields.entries()) {
        const fieldRequest = yield select(
            fromUser.getCreateFieldRequest,
            getSubresourceFieldBody(key, subresource, firstPosition + position),
        );
        const { error, response } = yield call(fetchSaga, fieldRequest);
        if (error) {
            missingFields = fields.slice(position);
            break;
        }
        createdIds[key] = response._id;
    }

    let titleMissing = false;
    if (titleField) {
        const titleId = createdIds[titleField];
        if (titleId) {
            const overviewRequest = yield select(
                fromUser.getPatchOverviewRequest,
                {
                    _id: titleId,
                    overview: Overview.SUBRESOURCE_TITLE,
                    subresourceId: subresource._id,
                },
            );
            const { error } = yield call(fetchSaga, overviewRequest);
            titleMissing = !!error;
        } else {
            titleMissing = true;
        }
    }

    yield put(loadField());
    yield put(loadSubresources());

    // one publication for every field, not one each
    const isPublished = yield select(fromPublication.hasPublishedDataset);
    const isAutoPublication = yield select(
        fromConfigTenant.isEnableAutoPublication,
    );
    if (Object.keys(createdIds).length && isPublished && isAutoPublication) {
        yield put(publish());
    }

    onDone({ id: subresource._id, missingFields, titleMissing });
}

// @ts-expect-error TS7031
export function* handleUpdateSubresource({ payload: resource }) {
    // @ts-expect-error TS7057
    const request = yield select(
        fromUser.getUpdateSubresourceRequest,
        resource,
    );
    const { error, response } = yield call(fetchSaga, request);
    if (error) {
        return;
    }

    yield put(updateSubresourceOptimistic(response));
    yield put(loadPublication({ forcePostComputation: true }));

    // @ts-expect-error TS7057
    return yield put(loadSubresources());
}

export type DeleteSubresourcePayload = {
    id: string;
    onDone(): void;
    onError(error: Error): void;
};

export function* handleDeleteSubresource({
    payload: { id, onDone, onError },
}: {
    payload: DeleteSubresourcePayload;
}): Generator<any, void, any> {
    const request = yield select(fromUser.getDeleteSubresourceRequest, id);
    const { error } = yield call(fetchSaga, request);
    if (error) {
        onError(error);
        return;
    }

    // out of the list before any page picks it to show
    yield put(deleteSubresourceOptimistic(id));
    // its fields went with it
    yield put(loadField());
    yield put(loadSubresources());

    const isPublished = yield select(fromPublication.hasPublishedDataset);
    const isAutoPublication = yield select(
        fromConfigTenant.isEnableAutoPublication,
    );
    if (isPublished && isAutoPublication) {
        yield put(publish());
    }

    onDone();
}

export function* watchLoadSubresourcesRequest() {
    yield takeLatest(
        [LOAD_SUBRESOURCES, IMPORT_FIELDS_SUCCESS],
        handleLoadSubresourcesRequest,
    );
}

export function* watchCreateSubresource() {
    // a second creation must not cut the first one short
    // @ts-expect-error TS2769
    yield takeEvery(CREATE_SUBRESOURCE, handleCreateSubresource);
}

export function* watchUpdateSubresource() {
    // @ts-expect-error TS2769
    yield takeLatest(UPDATE_SUBRESOURCE, handleUpdateSubresource);
}

export function* watchDeleteSubresource() {
    // @ts-expect-error TS2769
    yield takeLatest(DELETE_SUBRESOURCE, handleDeleteSubresource);
}

export default function* () {
    yield fork(watchLoadSubresourcesRequest);
    yield fork(watchCreateSubresource);
    yield fork(watchUpdateSubresource);
    yield fork(watchDeleteSubresource);
}
