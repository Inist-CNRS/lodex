import { call, put, select, takeLatest, all } from 'redux-saga/effects';

import getDocumentTransformer from '@lodex/frontend-common/utils/getDocumentTransformer';
import { fromUser, fromFields } from '@lodex/frontend-common/sharedSelectors';
import {
    fromConfigTenant,
    fromParsing,
    fromPublication,
} from '../../selectors';
import { LOAD_PARSING_RESULT_SUCCESS } from '../../parsing';
import { COMPUTE_PUBLICATION } from '../../publication';
import { publish } from '../../publish';
import { selectHasResourceTitle } from '../../publish/resourceTitle';

import {
    computePublicationPreviewSuccess,
    computePublicationPreviewError,
} from './index';

import {
    LOAD_FIELD_SUCCESS,
    REMOVE_FIELD_LIST_SUCCESS,
    REMOVE_FIELD_SUCCESS,
    SAVE_FIELD_SUCCESS,
} from '@lodex/frontend-common/fields/reducer';

export function* handleComputePublicationPreview() {
    try {
        // @ts-expect-error TS7057
        const fields = yield select(fromFields.getFields);
        // @ts-expect-error TS7057
        const lines = yield select(fromParsing.getExcerptLines);
        if (!fields.length || !lines.length) {
            // ends the isComputing state set by the reducer, or the spinner never stops
            yield put(computePublicationPreviewSuccess([]));
            return;
        }
        // @ts-expect-error TS7057
        const token = yield select(fromUser.getToken);
        // @ts-expect-error TS7057
        const transformDocument = yield call(
            getDocumentTransformer,
            fields,
            token,
        );

        // @ts-expect-error TS7057
        const preview = yield all(
            // @ts-expect-error TS7006
            lines.map((line) => call(transformDocument, line)),
        );

        yield put(computePublicationPreviewSuccess(preview));
    } catch (error) {
        yield put(computePublicationPreviewError(error));
    }
}

export function* handleRecomputePublication() {
    // @ts-expect-error TS7057
    const isPublished = yield select(fromPublication.hasPublishedDataset);
    // @ts-expect-error TS7057
    const isEnableAutoPublication = yield select(
        fromConfigTenant.isEnableAutoPublication,
    );

    if (!isPublished || !isEnableAutoPublication) {
        return;
    }
    // the API refuses to publish without a resource title: the publication
    // button says why
    // @ts-expect-error TS7057
    const hasResourceTitle = yield select(selectHasResourceTitle);
    if (!hasResourceTitle) {
        return;
    }

    yield put(publish());
}

export default function* watchComputePreview() {
    yield takeLatest(
        [
            LOAD_PARSING_RESULT_SUCCESS,
            LOAD_FIELD_SUCCESS,
            REMOVE_FIELD_SUCCESS,
            SAVE_FIELD_SUCCESS,
            COMPUTE_PUBLICATION,
        ],
        handleComputePublicationPreview,
    );

    yield takeLatest(
        [SAVE_FIELD_SUCCESS, REMOVE_FIELD_SUCCESS, REMOVE_FIELD_LIST_SUCCESS],
        handleRecomputePublication,
    );
}
