import { fireEvent, screen } from '@testing-library/react';
import { render } from '../test-utils';
import { FormDialog } from './FormDialog';

const renderDialog = (props = {}) => {
    const onClose = jest.fn();
    const onConfirm = jest.fn();
    render(
        <FormDialog
            open
            onClose={onClose}
            onConfirm={onConfirm}
            title="Title"
            confirmLabel="Save"
            {...props}
        >
            content
        </FormDialog>,
    );
    return { onClose, onConfirm };
};

describe('FormDialog', () => {
    it('renders the secondary action in the footer', () => {
        renderDialog({ secondaryAction: <button>Delete</button> });
        expect(
            screen.getByRole('button', { name: 'Delete' }),
        ).toBeInTheDocument();
    });

    it('blocks closing and shows progress while confirming', () => {
        const { onClose, onConfirm } = renderDialog({ isConfirming: true });

        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        fireEvent.click(screen.getByRole('button', { name: 'close' }));
        fireEvent.click(screen.getByRole('button', { name: /Save/ }));

        expect(onClose).not.toHaveBeenCalled();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    it('closes from Cancel when not confirming', () => {
        const { onClose } = renderDialog();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(onClose).toHaveBeenCalled();
    });
});
