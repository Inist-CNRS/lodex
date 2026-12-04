import { useQuery } from '@tanstack/react-query';
import type { AiSearchMessage } from '@lodex/common';
import { forgetDiscussionId } from './aiSearchStorage';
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

export const useAiSearchDiscussion = (discussionId: string | null) => {
    const { data: config } = useAiSearchConfig();
    const pollIntervalMs = config?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;

    return useQuery<AiSearchDiscussion, AiSearchError>({
        queryKey: ['ai-search', discussionId],
        enabled: !!discussionId,
        queryFn: async () => {
            try {
                return await aiSearchRequest<AiSearchDiscussion>(
                    `/api/ai-search/${encodeURIComponent(discussionId as string)}`,
                );
            } catch (error) {
                if ((error as AiSearchError).code === 404) {
                    forgetDiscussionId();
                }
                throw error;
            }
        },
        retry: (failureCount, error) => error.code !== 404 && failureCount < 2,
        refetchInterval: (data) =>
            isPending(data?.messages) ? pollIntervalMs : false,
    });
};
