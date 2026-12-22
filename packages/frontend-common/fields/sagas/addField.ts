import { put, takeLatest } from 'redux-saga/effects';
import { push } from 'redux-first-history';

import { ADD_FIELD } from '../reducer';
import { getDisplayPath } from '@lodex/common';

// @ts-expect-error TS7031
export function* handleAddField({ payload }) {
    const { scope } = payload;
    if (scope) {
        yield put(push(`${getDisplayPath(scope, payload)}/edit/new`));
    }
}

export default function* watchLoadField() {
    // @ts-expect-error TS2769
    yield takeLatest([ADD_FIELD], handleAddField);
}
