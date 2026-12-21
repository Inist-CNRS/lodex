import config from 'config';

import {
    checkAuthorDailyQuota,
    consumeAuthorDailyQuota,
} from './startInstanceQuota';
import { getAiSearchRedis } from './aiSearch/rateLimit';

jest.mock('./aiSearch/rateLimit', () => ({
    getAiSearchRedis: jest.fn(),
}));
jest.mock('./logger', () => ({
    __esModule: true,
    default: () => ({ error: jest.fn() }),
}));

const mockRedis = (values: { get?: string | null; incr?: number } = {}) => {
    const redis = {
        get: jest.fn().mockResolvedValue(values.get ?? null),
        incr: jest.fn().mockResolvedValue(values.incr ?? 1),
        expire: jest.fn().mockResolvedValue(1),
    };
    jest.mocked(getAiSearchRedis).mockReturnValue(redis as any);
    return redis;
};

describe('checkAuthorDailyQuota', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should allow while under the daily limit', async () => {
        mockRedis({ get: '3' });

        await expect(checkAuthorDailyQuota('jane@univ.fr')).resolves.toEqual({
            allowed: true,
        });
    });

    it('should refuse at the daily limit, with the limit in the result', async () => {
        mockRedis({ get: '10' });

        await expect(checkAuthorDailyQuota('jane@univ.fr')).resolves.toEqual({
            allowed: false,
            limit: 10,
        });
    });

    it('should fail open when redis is down', async () => {
        const redis = mockRedis();
        redis.get.mockRejectedValue(new Error('redis down'));

        await expect(checkAuthorDailyQuota('jane@univ.fr')).resolves.toEqual({
            allowed: true,
        });
    });

    it('should not touch redis when the limit is disabled', async () => {
        const get = config.get.bind(config);
        jest.spyOn(config, 'get').mockImplementation(((key: string) =>
            key === 'startInstanceMaxPerAuthorPerDay' ? 0 : get(key)) as any);
        const redis = mockRedis();

        await expect(checkAuthorDailyQuota('jane@univ.fr')).resolves.toEqual({
            allowed: true,
        });
        expect(redis.get).not.toHaveBeenCalled();
    });
});

describe('consumeAuthorDailyQuota', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('should count one creation on a hashed key and set the TTL on the first of the day', async () => {
        const redis = mockRedis({ incr: 1 });

        await consumeAuthorDailyQuota('jane@univ.fr');

        expect(redis.incr).toHaveBeenCalledWith(
            expect.stringMatching(/^start-instance:author:[0-9a-f]{64}:d:\d+$/),
        );
        expect(redis.expire).toHaveBeenCalledWith(expect.any(String), 86400);
    });

    it('should not reset the TTL on later creations of the day', async () => {
        const redis = mockRedis({ incr: 5 });

        await consumeAuthorDailyQuota('jane@univ.fr');

        expect(redis.incr).toHaveBeenCalled();
        expect(redis.expire).not.toHaveBeenCalled();
    });

    it('should never block the creation when redis is down', async () => {
        const redis = mockRedis();
        redis.incr.mockRejectedValue(new Error('redis down'));

        await expect(
            consumeAuthorDailyQuota('jane@univ.fr'),
        ).resolves.toBeUndefined();
    });
});
