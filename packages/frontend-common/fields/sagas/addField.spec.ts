import { put } from 'redux-saga/effects';

import { push } from 'redux-first-history';
import { handleAddField } from './addField';

describe('fields saga', () => {
    describe('handleAddField', () => {
        it('should redirect to edited field if filter is defined', () => {
            const saga = handleAddField({
                payload: { scope: 'bar' },
            });
            expect(saga.next().value).toEqual(
                put({
                    type: '@@router/CALL_HISTORY_METHOD',
                    payload: {
                        args: ['/display/bar/edit/new'],
                        method: 'push',
                    },
                }),
            );
        });

        it.each([
            [{ scope: 'page', pageId: 'p1' }, '/display/pages/p1/edit/new'],
            [{ scope: 'document' }, '/display/document/main/edit/new'],
            [
                { scope: 'document', subresourceId: 's1' },
                '/display/document/subresource/s1/edit/new',
            ],
        ])('should redirect %j to %s', (payload, path) => {
            expect(handleAddField({ payload }).next().value).toEqual(
                put(push(path)),
            );
        });
    });
});
