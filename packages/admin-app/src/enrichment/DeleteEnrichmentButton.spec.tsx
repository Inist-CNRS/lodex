import '@testing-library/jest-dom';
import { screen, waitFor } from '@testing-library/react';
import { deleteEnrichment } from '../api/enrichment';
import { render, userEvent } from '../test-utils';
import { DeleteEnrichmentButton } from './DeleteEnrichmentButton';

jest.mock('../api/enrichment', () => ({
    deleteEnrichment: jest.fn(() => Promise.resolve({ response: {} })),
}));

describe('DeleteEnrichmentButton', () => {
    const setup = () => {
        const props = {
            history: { push: jest.fn() },
            onDeleteStart: jest.fn(),
            onDeleteEnd: jest.fn(),
        };
        render(<DeleteEnrichmentButton disabled={false} id="id" {...props} />);
        return props;
    };

    beforeEach(() => jest.clearAllMocks());

    it('should ask for a confirmation before deleting', async () => {
        setup();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'delete' }));

        expect(
            screen.getByRole('dialog', {
                name: 'confirm_enrichment_deletion_title',
            }),
        ).toBeInTheDocument();
        expect(deleteEnrichment).not.toHaveBeenCalled();
    });

    it('should delete nothing when cancelled', async () => {
        const { onDeleteStart, history } = setup();
        await userEvent.click(screen.getByRole('button', { name: 'delete' }));

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
        );
        expect(onDeleteStart).not.toHaveBeenCalled();
        expect(deleteEnrichment).not.toHaveBeenCalled();
        expect(history.push).not.toHaveBeenCalled();
    });

    it('should delete the enrichment and go back to the list when confirmed', async () => {
        const { onDeleteStart, onDeleteEnd, history } = setup();
        await userEvent.click(screen.getByRole('button', { name: 'delete' }));

        await userEvent.click(screen.getByRole('button', { name: 'Accept' }));

        expect(onDeleteStart).toHaveBeenCalledTimes(1);
        expect(deleteEnrichment).toHaveBeenCalledWith('id');
        await waitFor(() =>
            expect(history.push).toHaveBeenCalledWith('/data/enrichment'),
        );
        expect(onDeleteEnd).toHaveBeenCalledTimes(1);
    });
});
