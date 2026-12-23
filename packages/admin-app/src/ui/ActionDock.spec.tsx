import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '../test-utils';
import { ActionDock } from './ActionDock';

describe('ActionDock', () => {
    it('offers cancel and save once something changed', () => {
        const onCancel = jest.fn();
        const onSave = jest.fn();
        render(<ActionDock isDirty onCancel={onCancel} onSave={onSave} />);

        // a change is not an error: no warning next to the buttons
        expect(screen.queryByText('unsaved_changes')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        fireEvent.click(screen.getByRole('button', { name: 'save' }));
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('is the submit button of the surrounding form without onSave', () => {
        const onSubmit = jest.fn((event) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <input aria-label="name" />
                <input aria-label="url" />
                <ActionDock isDirty onCancel={jest.fn()} />
            </form>,
        );

        expect(screen.getByRole('button', { name: 'save' })).toHaveAttribute(
            'type',
            'submit',
        );
        fireEvent.click(screen.getByRole('button', { name: 'save' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('disables save when asked', () => {
        render(
            <ActionDock
                isDirty
                isSaveDisabled
                onCancel={jest.fn()}
                onSave={jest.fn()}
            />,
        );
        expect(screen.getByRole('button', { name: 'save' })).toBeDisabled();
    });

    it('disables cancel while saving, so that the form is not reset under the save', () => {
        render(<ActionDock isDirty isCancelDisabled onCancel={jest.fn()} />);

        expect(screen.getByRole('button', { name: 'cancel' })).toBeDisabled();
    });

    it('shows the idle action while nothing changed', () => {
        render(
            <ActionDock
                isDirty={false}
                onCancel={jest.fn()}
                onSave={jest.fn()}
                idleAction={<button>Fermer</button>}
            />,
        );
        expect(screen.getByText('no_changes')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Fermer' }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'save' })).toBeNull();
    });

    it('asks before a reload while there are unsaved changes, when asked to', () => {
        const { rerender } = render(
            <ActionDock isDirty shouldConfirmLeave onCancel={jest.fn()} />,
        );
        const blocked = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(blocked);
        expect(blocked.defaultPrevented).toBe(true);

        rerender(
            <ActionDock
                isDirty
                shouldConfirmLeave={false}
                onCancel={jest.fn()}
            />,
        );
        const allowed = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(allowed);
        expect(allowed.defaultPrevented).toBe(false);
    });

    it('opens and closes the preview, keeping its summary visible', async () => {
        render(
            <ActionDock
                isDirty={false}
                onCancel={jest.fn()}
                onSave={jest.fn()}
                preview={{
                    title: 'Aperçu de la valeur*',
                    summary: <span>{'"Rocky"'}</span>,
                    content: <p>Toutes les valeurs</p>,
                }}
            />,
        );
        const toggle = screen.getByRole('button', {
            name: 'Aperçu de la valeur*',
        });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText('"Rocky"')).toBeInTheDocument();

        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Toutes les valeurs')).toBeVisible();

        // a click in the preview keeps it, a click on the page closes it
        fireEvent.click(screen.getByText('Toutes les valeurs'));
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        // the listener starts one tick after the mount
        await act(() => new Promise((resolve) => setTimeout(resolve)));
        fireEvent.click(document.body);
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
});
