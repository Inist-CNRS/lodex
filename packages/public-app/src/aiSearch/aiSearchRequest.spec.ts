import fetch from '@lodex/frontend-common/fetch/fetch';
import { fetchDiscussionsForSearch } from './aiSearchRequest';

jest.mock('@lodex/frontend-common/fetch/fetch', () => jest.fn());

const mockFetch = fetch as unknown as jest.Mock;

// the request body is serialized by getRequest
const idsOf = (request: any): string[] => JSON.parse(request.body).ids;

const discussionsOf = (ids: string[]) =>
    ids.map((discussionId) => ({ discussionId, messages: [] }));

describe('fetchDiscussionsForSearch', () => {
    beforeEach(() => {
        mockFetch.mockReset();
        mockFetch.mockImplementation(async (request: any) => ({
            response: { discussions: discussionsOf(idsOf(request)) },
        }));
    });

    it('sends no request for no id', async () => {
        await expect(fetchDiscussionsForSearch([])).resolves.toEqual([]);
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it('sends the ids in the body of a POST', async () => {
        await expect(fetchDiscussionsForSearch(['a', 'b'])).resolves.toEqual(
            discussionsOf(['a', 'b']),
        );

        expect(mockFetch).toHaveBeenCalledTimes(1);
        const request = mockFetch.mock.calls[0][0];
        expect(request.method).toBe('POST');
        expect(request.url).toBe('/api/ai-search/discussions');
        expect(JSON.parse(request.body)).toEqual({ ids: ['a', 'b'] });
    });

    it('splits more than 200 ids into batches and merges them', async () => {
        const ids = Array.from({ length: 450 }, (_, i) => `id-${i}`);

        const result = await fetchDiscussionsForSearch(ids);

        expect(mockFetch.mock.calls.map(([r]) => idsOf(r).length)).toEqual([
            200, 200, 50,
        ]);
        expect(result).toEqual(discussionsOf(ids));
    });

    it('rejects when one batch fails', async () => {
        const error = new Error('boom');
        mockFetch
            .mockImplementationOnce(async (request: any) => ({
                response: { discussions: discussionsOf(idsOf(request)) },
            }))
            .mockImplementationOnce(async () => ({ error }));
        const ids = Array.from({ length: 450 }, (_, i) => `id-${i}`);

        await expect(fetchDiscussionsForSearch(ids)).rejects.toBe(error);
    });
});
