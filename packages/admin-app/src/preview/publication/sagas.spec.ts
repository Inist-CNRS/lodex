import { all, call, put, select } from 'redux-saga/effects';

import getDocumentTransformer from '@lodex/frontend-common/utils/getDocumentTransformer';
import { fromFields, fromUser } from '@lodex/frontend-common/sharedSelectors';
import {
    fromParsing,
    fromPublication,
    fromConfigTenant,
} from '../../selectors';
import { publish } from '../../publish';
import { selectHasResourceTitle } from '../../publish/resourceTitle';

import {
    handleComputePublicationPreview,
    handleRecomputePublication,
} from './sagas';

import {
    computePublicationPreviewSuccess,
    computePublicationPreviewError,
} from './index';

describe('publication saga', () => {
    describe('handleRecomputePublication', () => {
        it.each([
            [false, false],
            [false, true],
            [true, false],
        ])(
            'should not publish when published is %s and automatic publication is %s',
            (isPublished, isEnableAutoPublication) => {
                const saga = handleRecomputePublication();
                expect(saga.next().value).toEqual(
                    select(fromPublication.hasPublishedDataset),
                );
                expect(saga.next(isPublished).value).toEqual(
                    select(fromConfigTenant.isEnableAutoPublication),
                );

                expect(saga.next(isEnableAutoPublication).done).toBe(true);
            },
        );

        describe('if published', () => {
            it('should put publish with a resource title', () => {
                const saga = handleRecomputePublication();
                saga.next();
                saga.next(true);
                expect(saga.next(true).value).toEqual(
                    select(selectHasResourceTitle),
                );
                expect(saga.next(true).value).toEqual(put(publish()));
            });

            // the API would refuse it: the publication button says why
            it('should not publish without a resource title', () => {
                const saga = handleRecomputePublication();
                saga.next();
                saga.next(true);
                saga.next(true);
                expect(saga.next(false).done).toBe(true);
            });
        });
    });

    describe('handleComputePublicationPreview', () => {
        const saga = handleComputePublicationPreview();
        const token = 'token';
        const fields = 'fields';
        const lines = ['line1', 'line2'];
        const transformDocument = () => {};

        it('should select fromFields.getFields', () => {
            expect(saga.next().value).toEqual(select(fromFields.getFields));
        });

        it('should select fromParsing.getExcerptLines', () => {
            expect(saga.next(fields).value).toEqual(
                select(fromParsing.getExcerptLines),
            );
        });

        it('should select getToken', () => {
            expect(saga.next(lines).value).toEqual(select(fromUser.getToken));
        });

        it('should call getDocumentTransformer with correct context and field', () => {
            expect(saga.next(token).value).toEqual(
                call(getDocumentTransformer, fields, token),
            );
        });

        it('should call transformDocument for each lines', () => {
            expect(saga.next(transformDocument).value).toEqual(
                // @ts-expect-error TS2769
                all(lines.map((line) => call(transformDocument, line))),
            );
        });

        it('should put computePreviewSuccess action', () => {
            expect(saga.next('preview').value).toEqual(
                put(computePublicationPreviewSuccess('preview')),
            );
        });

        it('should put computePreviewError action with error if any', () => {
            const failedSaga = handleComputePublicationPreview();
            const error = { message: 'foo' };
            failedSaga.next();
            failedSaga.next();
            expect(failedSaga.throw(error).value).toEqual(
                put(computePublicationPreviewError(error)),
            );
        });

        it('should put an empty preview and end if no fields returned', () => {
            const it = handleComputePublicationPreview();
            expect(it.next().value).toEqual(select(fromFields.getFields));
            expect(it.next([]).value).toEqual(
                select(fromParsing.getExcerptLines),
            );
            expect(it.next(lines).value).toEqual(
                put(computePublicationPreviewSuccess([])),
            );
            expect(it.next().done).toBe(true);
        });

        it('should put an empty preview and end if no lines returned', () => {
            const it = handleComputePublicationPreview();
            expect(it.next().value).toEqual(select(fromFields.getFields));
            expect(it.next(fields).value).toEqual(
                select(fromParsing.getExcerptLines),
            );
            expect(it.next([]).value).toEqual(
                put(computePublicationPreviewSuccess([])),
            );
            expect(it.next().done).toBe(true);
        });
    });
});
