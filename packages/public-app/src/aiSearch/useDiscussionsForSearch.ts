import { useQuery } from '@tanstack/react-query';
import {
    fetchDiscussionsForSearch,
    type AiSearchError,
} from './aiSearchRequest';
import type { AiSearchDiscussion } from './useAiSearchDiscussion';

// Not cached: the search popup mounts its user at each opening, which loads
// the discussions afresh, and the data is dropped once the popup has closed
export const useDiscussionsForSearch = (ids: string[]) =>
    useQuery<AiSearchDiscussion[], AiSearchError>({
        queryKey: ['ai-search-search', ids],
        enabled: ids.length > 0,
        queryFn: () => fetchDiscussionsForSearch(ids),
        staleTime: 0,
        cacheTime: 0,
        // loaded once per opening: never again, nor compared deeply (it can
        // weigh megabytes)
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        structuralSharing: false,
        // the results stay while the list changes (another tab): no spinner
        keepPreviousData: true,
    });
