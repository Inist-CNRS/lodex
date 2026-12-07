import { call, put, select } from 'redux-saga/effects';

import {
    loadRemovedResourcePageError,
    loadRemovedResourcePageSuccess,
} from '../index';

import { handleLoadRemovedResourcePageRequest } from './loadRemovedResource';
import fetchSaga from '@lodex/frontend-common/fetch/fetchSaga';
import { fromUser } from '@lodex/frontend-common/sharedSelectors';

describe('load removed resources saga', () => {
    describe('handleLoadRemovedResourcePageRequest', () => {
        const saga = handleLoadRemovedResourcePageRequest({
            payload: { page: 10, perPage: 42 },
        });

        it('should select getLoadRemovedResourcePageRequest', () => {
            expect(saga.next().value).toEqual(
                select(fromUser.getLoadRemovedResourcePageRequest, {
                    page: 10,
                    perPage: 42,
                }),
            );
        });

        it('should call fetchDafetchSagataset with the request', () => {
            // @ts-expect-error TS2345
            expect(saga.next('request').value).toEqual(
                call(fetchSaga, 'request'),
            );
        });

        it('should put loadRemovedResourcePageSuccess action', () => {
            expect(
                // @ts-expect-error TS2345
                saga.next({ response: { data: [{ foo: 42 }], total: 100 } })
                    .value,
            ).toEqual(
                put(
                    loadRemovedResourcePageSuccess({
                        resources: [{ foo: 42 }],
                        page: 10,
                        perPage: 42,
                        total: 100,
                    }),
                ),
            );
        });

        it('should put loadRemovedResourcePageError action with error if any', () => {
            const failedSaga = handleLoadRemovedResourcePageRequest({
                payload: { page: 0, perPage: 20 },
            });
            failedSaga.next();
            failedSaga.next();
            // @ts-expect-error TS2345
            expect(failedSaga.next({ error: 'foo' }).value).toEqual(
                put(loadRemovedResourcePageError('foo')),
            );
        });
    });
});
