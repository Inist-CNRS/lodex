import { useDispatch } from 'react-redux';
import { useHistory } from 'react-router';

import {
    createSubresource as createSubresourceAction,
    type SubResource,
} from './index';
import SubresourceForm from './SubresourceForm';
import { useCallback } from 'react';

export const AddSubresource = () => {
    const history = useHistory();
    const dispatch = useDispatch();
    const onSubmit = useCallback(
        (resource: SubResource) => {
            dispatch(
                createSubresourceAction({
                    resource,
                    onDone: ({ id }: { id: string }) =>
                        history.push(`/display/document/subresource/${id}`),
                    onError: () => {},
                }),
            );
        },
        [history, dispatch],
    );
    return <SubresourceForm onSubmit={onSubmit} />;
};
