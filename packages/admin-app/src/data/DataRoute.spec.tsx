import { screen } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';
import { TaskStatus } from '@lodex/common';
import { render, userEvent } from '../test-utils';
import { SiteWizardContext } from '../siteWizard/SiteWizardContext';
import { DataRouteComponent } from './DataRoute';

jest.mock('../upload/UploadPage', () => ({
    UploadPage: ({ onOpenWizard }: { onOpenWizard?: () => void }) => (
        <div data-testid="upload">
            {onOpenWizard && (
                <button onClick={onOpenWizard}>site_wizard_open</button>
            )}
        </div>
    ),
}));

jest.mock('../parsing/ParsingResult', () => ({
    __esModule: true,
    default: ({
        precomputedId,
        title,
        notice,
    }: {
        precomputedId?: string;
        title?: string;
        notice?: React.ReactNode;
    }) => (
        <div data-testid="parsing-result">
            {precomputedId}
            <h1>{title}</h1>
            {notice}
        </div>
    ),
}));

let mockPrecomputations: { id: string; name: string; status: string }[] = [];
let mockIsLoading = false;
jest.mock('./useFetchPrecomputations', () => ({
    useFetchPrecomputations: () => ({
        isPrecomputationsLoading: mockIsLoading,
        precomputations: mockPrecomputations,
        precomputationsError: null,
    }),
}));

const openWizard = jest.fn();

const renderRoute = (canUploadFile: boolean, isUploading = false) =>
    render(
        <SiteWizardContext.Provider value={{ openWizard }}>
            <DataRouteComponent
                canUploadFile={canUploadFile}
                isUploading={isUploading}
                hasPublishedDataset={false}
            />
        </SiteWizardContext.Provider>,
    );

// the precomputed tab of an instance with data
const precomputationTab = (
    <MemoryRouter initialEntries={['/data/precomputation']}>
        <Route path="/data">
            <DataRouteComponent
                canUploadFile={false}
                isUploading={false}
                hasPublishedDataset={false}
            />
        </Route>
    </MemoryRouter>
);
const renderPrecomputationTab = () => render(precomputationTab);

describe('DataRouteComponent', () => {
    beforeEach(() => {
        openWizard.mockClear();
        mockPrecomputations = [];
        mockIsLoading = false;
    });

    it('should let the upload screen reopen the site wizard when the instance is empty', async () => {
        renderRoute(true);

        expect(screen.getByTestId('upload')).toBeInTheDocument();
        await userEvent.click(screen.getByText('site_wizard_open'));
        expect(openWizard).toHaveBeenCalledTimes(1);
    });

    it('should not render the upload screen when data exists', () => {
        renderRoute(false);

        expect(screen.queryByTestId('upload')).not.toBeInTheDocument();
        expect(screen.queryByText('site_wizard_open')).not.toBeInTheDocument();
    });

    it('should show the import placeholder instead of the upload screen while importing', () => {
        renderRoute(true, true);

        expect(screen.queryByTestId('upload')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('should show a single finished precomputation without choosing it, and keep it when another is added', () => {
        mockPrecomputations = [
            { id: 'pc1', name: 'Only', status: TaskStatus.FINISHED },
        ];
        const { rerender } = renderPrecomputationTab();

        expect(screen.getByTestId('parsing-result')).toHaveTextContent('pc1');

        mockPrecomputations = [
            ...mockPrecomputations,
            { id: 'pc2', name: 'New', status: TaskStatus.FINISHED },
        ];
        rerender(precomputationTab);
        expect(screen.getByTestId('parsing-result')).toHaveTextContent('pc1');
    });

    it('should ask to choose a running precomputation, not show it', () => {
        mockPrecomputations = [
            { id: 'pc1', name: 'Running', status: TaskStatus.IN_PROGRESS },
        ];
        renderPrecomputationTab();

        expect(screen.queryByTestId('parsing-result')).not.toBeInTheDocument();
        expect(screen.getByText('select_precomputed_data')).toBeInTheDocument();
    });

    it('should ask to choose among several finished precomputations', () => {
        mockPrecomputations = [
            { id: 'pc1', name: 'First', status: TaskStatus.FINISHED },
            { id: 'pc2', name: 'Second', status: TaskStatus.FINISHED },
        ];
        renderPrecomputationTab();

        expect(screen.queryByTestId('parsing-result')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Second/ })).toBeEnabled();
    });

    it('should show the precomputation picked in the list, not a running one', async () => {
        mockPrecomputations = [
            { id: 'pc1', name: 'First', status: TaskStatus.FINISHED },
            { id: 'pc2', name: 'Running', status: TaskStatus.IN_PROGRESS },
        ];
        renderPrecomputationTab();

        expect(screen.getByRole('button', { name: /Running/ })).toBeDisabled();
        await userEvent.click(screen.getByRole('button', { name: /First/ }));
        expect(screen.getByTestId('parsing-result')).toHaveTextContent('pc1');
    });

    it('should title the results with the precomputation and link back to the dataset', () => {
        mockPrecomputations = [
            { id: 'pc1', name: 'Statistics', status: TaskStatus.FINISHED },
        ];
        renderPrecomputationTab();

        expect(screen.getByRole('heading')).toHaveTextContent('Statistics');
        expect(
            screen.getByRole('link', { name: 'precomputed_settings' }),
        ).toHaveAttribute('href', '/data/precomputed/pc1');
        expect(
            screen.getByRole('link', { name: 'back_to_dataset' }),
        ).toHaveAttribute('href', '/data/dataset');
    });

    it('should not tell there is no precomputation while the list loads', () => {
        mockIsLoading = true;
        renderPrecomputationTab();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();
        expect(
            screen.queryByText('no_precomputed_data'),
        ).not.toBeInTheDocument();
    });
});
