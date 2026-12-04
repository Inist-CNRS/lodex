import { screen } from '@testing-library/react';
import { Route } from 'react-router-dom';
import { render, userEvent } from '../test-utils';
import ImportHasRelaunchDialog from './ImportHasRelaunchDialog';

const renderDialog = (data: {
    hasEnrichments: boolean;
    hasPrecomputed: boolean;
}) => {
    const onClose = jest.fn();
    render(
        <>
            <ImportHasRelaunchDialog onClose={onClose} data={data} />
            <Route
                path="*"
                render={({ location }) => (
                    <span data-testid="path">{location.pathname}</span>
                )}
            />
        </>,
    );
    return { onClose };
};

describe('ImportHasRelaunchDialog', () => {
    it('only offers the pages of what the model brings', () => {
        renderDialog({ hasEnrichments: true, hasPrecomputed: false });
        expect(
            screen.getByText('dialog_import_has_enrichments_description'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'enrichment' }),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'precomputed' }),
        ).toBeNull();
        expect(screen.queryByRole('button', { name: 'cancel' })).toBeNull();
    });

    it('closes and opens the precomputed page', async () => {
        const { onClose } = renderDialog({
            hasEnrichments: true,
            hasPrecomputed: true,
        });
        expect(
            screen.getByText('dialog_import_has_enrichments_and_precomputed'),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'precomputed' }),
        );

        expect(onClose).toHaveBeenCalled();
        expect(screen.getByTestId('path')).toHaveTextContent(
            '/data/precomputed',
        );
    });

    it('closes on confirm', async () => {
        const { onClose } = renderDialog({
            hasEnrichments: false,
            hasPrecomputed: true,
        });
        await userEvent.click(screen.getByRole('button', { name: 'confirm' }));
        expect(onClose).toHaveBeenCalled();
    });
});
