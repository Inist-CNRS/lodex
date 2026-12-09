import { useQuery } from '@tanstack/react-query';
import { aiSearchRequest } from './aiSearchRequest';

export type AiSearchPublicConfig = {
    enabled: boolean;
    documentationUrl: string | null;
    pollIntervalMs: number;
    maxQuestionLength: number;
    // the messages a discussion holds at most (absent from an older API)
    maxMessages?: number;
};

export const DEFAULT_POLL_INTERVAL_MS = 2000;

export const useAiSearchConfig = () =>
    useQuery<AiSearchPublicConfig>({
        queryKey: ['ai-search-config'],
        queryFn: () =>
            aiSearchRequest<AiSearchPublicConfig>('/api/ai-search/config'),
        staleTime: Infinity,
    });
