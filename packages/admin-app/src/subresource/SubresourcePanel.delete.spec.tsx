import { screen, waitFor } from '@testing-library/react';
import { act } from 'react';

import { render, userEvent } from '../test-utils';
import { DELETE_SUBRESOURCE } from './index';
import { SubresourcePanel } from './SubresourcePanel';
import type { DeleteSubresourcePayload } from './sagas';

const mockDispatch = jest.fn();
jest.mock('react-redux', () => ({
    ...jest.requireActual('react-redux'),
    useDispatch: () => mockDispatch,
}));

const subresource = {
    _id: 's1',
    name: 'Authors',
    path: 'authors',
    identifier: 'id',
};

const deleteIt = async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();
    render(
        <SubresourcePanel
            mode="edit"
            open
            onClose={onClose}
            subresource={subresource}
        />,
    );
    await user.click(screen.getByRole('button', { name: 'delete' }));
    await waitFor(() =>
        expect(
            screen.getByText('confirm_delete_subresource'),
        ).toBeInTheDocument(),
    );
    const buttons = screen.getAllByRole('button', { name: 'delete' });
    await user.click(buttons[buttons.length - 1]);
    const action = mockDispatch.mock.calls.find(
        ([{ type }]) => type === DELETE_SUBRESOURCE,
    )?.[0];
    return { onClose, payload: action?.payload as DeleteSubresourcePayload };
};

describe('SubresourcePanel delete', () => {
    beforeEach(() => mockDispatch.mockReset());

    it('stays open until the subresource is deleted', async () => {
        const { onClose, payload } = await deleteIt();

        expect(payload.id).toBe('s1');
        expect(onClose).not.toHaveBeenCalled();

        act(() => payload.onDone());
        expect(onClose).toHaveBeenCalled();
    });

    it('shows why the subresource is not deleted', async () => {
        const { onClose, payload } = await deleteIt();

        act(() => payload.onError(new Error('Nope')));

        expect(screen.getByText('Nope')).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
    });
});
