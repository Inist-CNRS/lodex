import { useQuery } from '@tanstack/react-query';
import type { AiSearchMessage } from '@lodex/common';
import { aiSearchRequest, type AiSearchError } from './aiSearchRequest';
import {
    DEFAULT_POLL_INTERVAL_MS,
    useAiSearchConfig,
} from './useAiSearchConfig';

export type AiSearchDiscussion = {
    discussionId: string;
    messages: AiSearchMessage[];
};

export const isPending = (messages: AiSearchMessage[] | undefined) =>
    messages?.[messages.length - 1]?.status === 'pending';

// No room left for a question and its answer: the bound of the API (addQuestion)
export const isFull = (
    messages: AiSearchMessage[],
    maxMessages: number | undefined,
) => !!maxMessages && messages.length >= maxMessages - 1;

export const useAiSearchDiscussion = (discussionId: string | null) => {
    const { data: config } = useAiSearchConfig();
    const pollIntervalMs = config?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;

    return useQuery<AiSearchDiscussion, AiSearchError>({
        queryKey: ['ai-search', discussionId],
        enabled: !!discussionId,
        // a 404 (discussion gone) is handled by the page, which owns the
        // stored open discussion
        queryFn: () =>
            aiSearchRequest<AiSearchDiscussion>(
                `/api/ai-search/${encodeURIComponent(discussionId as string)}`,
            ),
        retry: (failureCount, error) => error.code !== 404 && failureCount < 2,
        refetchInterval: (data) =>
            isPending(data?.messages) ? pollIntervalMs : false,
    });
};
