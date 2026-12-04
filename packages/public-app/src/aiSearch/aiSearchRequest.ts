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

export const aiSearchRequest = async <T>(
    url: string,
    method: 'GET' | 'POST' = 'GET',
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
