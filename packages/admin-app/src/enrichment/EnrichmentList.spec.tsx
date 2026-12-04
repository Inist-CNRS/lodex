import { render } from '../test-utils';
import { EnrichmentErrors } from './EnrichmentErrors';
import { EnrichmentList } from './EnrichmentList';
import type { Enrichment } from './index';

const Noop = () => null;
jest.mock('./EnrichmentStatus', () => Noop);
jest.mock('./RunButton', () => Noop);

const defaultProps = {
    enrichments: [],
    isLoadEnrichmentsPending: false,
    isRunAllEnrichmentPending: false,
    runAllEnrichmentError: null,
    onLaunchAllEnrichment: jest.fn(),
    onRetryEnrichment: jest.fn(),
    onRunAllEnrichmentClearError: jest.fn(),
};

describe('<EnrichmentList />', () => {
    it('should invite to create the first enrichment', () => {
        const screen = render(<EnrichmentList {...defaultProps} />);

        expect(
            screen.getByRole('heading', { name: 'enrichment_empty_title' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'create_enrichment' }),
        ).toHaveAttribute('href', '/data/enrichment/add');
    });

    it('should list the enrichments', () => {
        const screen = render(
            <EnrichmentList
                {...defaultProps}
                enrichments={[
                    {
                        _id: 'e1',
                        name: 'Genres',
                        sourceColumn: 'title',
                        subPath: '',
                        advancedMode: false,
                        errorCount: 2,
                    } as Enrichment,
                ]}
            />,
        );

        expect(screen.getByText('Genres')).toBeInTheDocument();
        expect(
            screen.queryByText('enrichment_empty_title'),
        ).not.toBeInTheDocument();
    });
});

describe('<EnrichmentErrors />', () => {
    it('should retry the rows in error', () => {
        const onRetry = jest.fn();
        const screen = render(
            <EnrichmentErrors errorCount={2} onRetry={onRetry} />,
        );

        expect(screen.getByText(/enrichment_error_count/)).toBeInTheDocument();
        screen.getByRole('button', { name: 'retry' }).click();
        expect(onRetry).toHaveBeenCalled();
    });

    it('should show a dash without errors', () => {
        const screen = render(<EnrichmentErrors onRetry={jest.fn()} />);

        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
});
