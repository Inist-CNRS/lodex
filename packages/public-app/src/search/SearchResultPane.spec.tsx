import { useSearchPaneContext } from '@lodex/frontend-common/search/useSearchPaneContext';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { SearchResultPane } from './SearchResultPane';
import { useListSearchResult } from './useListSearchResult';

jest.mock('@lodex/frontend-common/i18n/I18NContext', () => ({
    useTranslate: () => ({
        translate: (key: string, params?: { total?: number }) => {
            if (key === 'istex_total') {
                return `${params?.total} results`;
            }
            if (key === 'search_load_more') {
                return 'Load more';
            }
            return key;
        },
    }),
}));
jest.mock('@lodex/frontend-common/search/useSearchPaneContext');
jest.mock('./useListSearchResult');
jest.mock('./SearchResult', () => ({
    __esModule: true,
    default: ({ result }: { result: { uri: string; title?: string } }) => (
        <div data-testid={`search-result-${result.uri}`}>
            <div data-testid="result-uri">{result.uri}</div>
            <div data-testid="result-title">{result.title}</div>
        </div>
    ),
}));

const mockUseSearchPaneContext = useSearchPaneContext as jest.MockedFunction<
    typeof useSearchPaneContext
>;
const mockUseListSearchResult = useListSearchResult as jest.MockedFunction<
    typeof useListSearchResult
>;

describe('SearchResultPane', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should not render content when filters is empty', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 0,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        expect(screen.queryByRole('heading')).not.toBeInTheDocument();
        expect(screen.queryByText(/results/i)).not.toBeVisible();
    });

    it('should render filter value and results count when filter is set', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'author',
                    value: 'John Doe',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 5,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        expect(
            screen.getByRole('heading', { name: 'John Doe' }),
        ).toBeInTheDocument();
        expect(screen.getByText('5 results')).toBeInTheDocument();
    });

    it('should display loading skeleton when data is pending', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'category',
                    value: 'Science',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: true,
            totalSearchResult: 0,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        expect(
            screen.getByRole('heading', { name: 'Science' }),
        ).toBeInTheDocument();

        // Should not display results count text when loading
        expect(screen.queryByText(/results/i)).not.toBeInTheDocument();
    });

    it('should render search results when available', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'topic',
                    value: 'Machine Learning',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        const mockFields = [
            { _id: '1', name: 'title' },
            { _id: '2', name: 'description' },
        ];

        const mockFieldNames = {
            uri: 'uri',
            title: 'title',
            description: 'description',
            detail1: undefined,
            detail2: undefined,
            detail3: undefined,
        };

        const mockSearchResult = [
            {
                uri: 'resource-1',
                title: 'Introduction to ML',
            },
            {
                uri: 'resource-2',
                title: 'Advanced ML Techniques',
            },
            {
                uri: 'resource-3',
                title: 'ML in Practice',
            },
        ];

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 3,
            searchResult: mockSearchResult,
            fields: mockFields,
            fieldNames: mockFieldNames,
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        expect(
            screen.getByRole('heading', { name: 'Machine Learning' }),
        ).toBeInTheDocument();
        expect(screen.getByText('3 results')).toBeInTheDocument();

        expect(
            screen.getByTestId('search-result-resource-1'),
        ).toBeInTheDocument();
        expect(
            screen.getByTestId('search-result-resource-2'),
        ).toBeInTheDocument();
        expect(
            screen.getByTestId('search-result-resource-3'),
        ).toBeInTheDocument();
    });

    it('should display 10 skeleton loaders when loading', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'year',
                    value: '2024',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: true,
            totalSearchResult: 0,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        const { container } = render(<SearchResultPane />);

        // Count MUI Skeleton components
        const skeletons = container.querySelectorAll('.MuiSkeleton-root');
        // 1 for the results count + 10 for the search results
        expect(skeletons.length).toBe(11);
    });

    it('should render empty list when no results are found', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'status',
                    value: 'published',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 0,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        expect(
            screen.getByRole('heading', { name: 'published' }),
        ).toBeInTheDocument();
        expect(screen.getByText('0 results')).toBeInTheDocument();
        expect(screen.queryByTestId(/search-result-/)).not.toBeInTheDocument();
    });

    it('should call fetchMoreResults when load more button is clicked', () => {
        const mockFetchMoreResults = jest.fn();

        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'author',
                    value: 'John Doe',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 25,
            searchResult: new Array(10).fill(null).map((_, i) => ({
                uri: `resource-${i}`,
                title: `Result ${i}`,
            })),
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: 'title',
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: mockFetchMoreResults,
        });

        render(<SearchResultPane />);

        const loadMoreButton = screen.getByRole('button', {
            name: 'Load more',
        });
        expect(loadMoreButton).toBeInTheDocument();
        expect(loadMoreButton).not.toBeDisabled();

        act(() => {
            fireEvent.click(loadMoreButton);
        });

        expect(mockFetchMoreResults).toHaveBeenCalledTimes(1);
    });

    it('should disable load more button when all results are loaded', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'author',
                    value: 'John Doe',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 10,
            searchResult: new Array(10).fill(null).map((_, i) => ({
                uri: `resource-${i}`,
                title: `Result ${i}`,
            })),
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: 'title',
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        const loadMoreButton = screen.getByRole('button', {
            name: 'Load more',
        });
        expect(loadMoreButton).toBeDisabled();
    });

    it('should disable load more button when loading', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'author',
                    value: 'John Doe',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: true,
            totalSearchResult: 25,
            searchResult: new Array(10).fill(null).map((_, i) => ({
                uri: `resource-${i}`,
                title: `Result ${i}`,
            })),
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: 'title',
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        const loadMoreButton = screen.getByRole('button', {
            name: 'Load more',
        });
        expect(loadMoreButton).toBeDisabled();
    });

    it('should enable load more button when there are more results to load', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [
                {
                    fieldName: 'author',
                    value: 'John Doe',
                },
            ],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });

        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 50,
            searchResult: new Array(10).fill(null).map((_, i) => ({
                uri: `resource-${i}`,
                title: `Result ${i}`,
            })),
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: 'title',
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        const loadMoreButton = screen.getByRole('button', {
            name: 'Load more',
        });
        expect(loadMoreButton).not.toBeDisabled();
    });

    it('should keep the theme hook class and a close button on the panel', () => {
        mockUseSearchPaneContext.mockReturnValue({
            filters: [{ fieldName: 'category', value: 'Science' }],
            selectOne: jest.fn(),
            selectMany: jest.fn(),
            browsing: false,
            browse: jest.fn(),
            clearFilters: jest.fn(),
        });
        mockUseListSearchResult.mockReturnValue({
            isListSearchResultPending: false,
            totalSearchResult: 0,
            searchResult: [],
            fields: [],
            fieldNames: {
                uri: 'uri',
                title: undefined,
                description: undefined,
                detail1: undefined,
                detail2: undefined,
                detail3: undefined,
            },
            fetchMoreResults: jest.fn(),
        });

        render(<SearchResultPane />);

        const region = screen.getByRole('region');
        expect(region).toHaveClass('search-result-pane');
        expect(
            within(region).getByRole('button', { name: 'close' }),
        ).toBeInTheDocument();
        // the fixed menu would hide the last results and "load more"
        expect(region).toHaveStyle({ height: 'calc(100% - 80px)' });
    });
});
