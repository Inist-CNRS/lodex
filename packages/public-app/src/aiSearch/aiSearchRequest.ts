import fetch from '@lodex/frontend-common/fetch/fetch';
import { getUserSessionStorageInfo } from '@lodex/frontend-common/getUserSessionStorageInfo';
import { getRequest } from '@lodex/frontend-common/user/reducer';

// no stored session (never logged in): the request goes without a token
const getToken = () => {
    try {
        return getUserSessionStorageInfo()?.token;
    } catch {
        return undefined;
    }
};

export type AiSearchError = Error & { code?: number };

/**
 * Deletes a discussion on the server. A discussion already gone (404) counts
 * as deleted; any other failure rejects.
 */
export const deleteAiSearchDiscussion = async (id: string): Promise<void> => {
    try {
        await aiSearchRequest(
            `/api/ai-search/${encodeURIComponent(id)}`,
            'DELETE',
        );
    } catch (error) {
        if ((error as AiSearchError).code !== 404) {
            throw error;
        }
    }
};

export const aiSearchRequest = async <T>(
    url: string,
    method: 'GET' | 'POST' | 'DELETE' = 'GET',
    body?: Record<string, unknown>,
): Promise<T> => {
    const token = getToken();
    const request = getRequest({ token }, { method, url, body });
    const { response, error } = await fetch(request);

    if (error) {
        throw error;
    }

    return response;
};
