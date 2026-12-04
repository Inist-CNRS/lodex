import type Redis from 'ioredis';
import { checkAiSearchRateLimit } from './rateLimit';

const mockLoggerError = jest.fn();
jest.mock('../logger', () => ({
    __esModule: true,
    default: () => ({
        error: (...args: unknown[]) => mockLoggerError(...args),
    }),
}));

const createFakeRedis = () => {
    const counters = new Map<string, number>();
    const ttls = new Map<string, number>();
    const redis = {
        multi() {
            const ops: Array<() => unknown> = [];
            const chain = {
                incr(key: string) {
                    ops.push(() => {
                        const value = (counters.get(key) ?? 0) + 1;
                        counters.set(key, value);
                        return value;
                    });
                    return chain;
                },
                expire(key: string, seconds: number) {
                    ops.push(() => {
                        ttls.set(key, seconds);
                        return 1;
                    });
                    return chain;
                },
                exec: async () => ops.map((op) => [null, op()]),
            };
            return chain;
        },
    };
    return { redis: redis as unknown as Pick<Redis, 'multi'>, counters, ttls };
};

describe('checkAiSearchRateLimit', () => {
    const now = new Date('2026-12-03T10:00:30Z');

    beforeEach(() => mockLoggerError.mockClear());

    it('allows the 10th question of the minute and refuses the 11th', async () => {
        const { redis } = createFakeRedis();
        for (let i = 0; i < 10; i++) {
            expect(
                await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now),
            ).toEqual({ allowed: true });
        }
        const result = await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now);
        expect(result).toEqual({
            allowed: false,
            retryAfterSeconds: expect.any(Number),
        });
        expect(
            (result as { retryAfterSeconds: number }).retryAfterSeconds,
        ).toBeLessThanOrEqual(60);
    });

    it('refuses the 101st question of the day for one IP', async () => {
        const { redis } = createFakeRedis();
        for (let i = 0; i < 100; i++) {
            // a new minute each time so that only the daily limit can trigger
            const at = new Date(now.getTime() + i * 60_000);
            expect(
                await checkAiSearchRateLimit(redis, 't', '1.1.1.1', at),
            ).toEqual({ allowed: true });
        }
        const result = await checkAiSearchRateLimit(
            redis,
            't',
            '1.1.1.1',
            new Date(now.getTime() + 100 * 60_000),
        );
        expect(result.allowed).toBe(false);
    });

    it('refuses the 2001st question of the day for the tenant, whatever the IP', async () => {
        const { redis } = createFakeRedis();
        for (let i = 0; i < 2000; i++) {
            expect(
                await checkAiSearchRateLimit(redis, 't', `ip-${i}`, now),
            ).toEqual({ allowed: true });
        }
        expect(
            (await checkAiSearchRateLimit(redis, 't', 'another-ip', now))
                .allowed,
        ).toBe(false);
    });

    it('does not count a question refused per IP in the daily and instance quotas', async () => {
        const { redis, counters } = createFakeRedis();
        for (let i = 0; i < 50; i++) {
            await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now);
        }
        const day = Math.floor(now.getTime() / 1000 / 86400);
        expect(counters.get(`ai-search:t:ip:1.1.1.1:d:${day}`)).toBe(10);
        expect(counters.get(`ai-search:t:d:${day}`)).toBe(10);
        expect(
            await checkAiSearchRateLimit(redis, 't', '2.2.2.2', now),
        ).toEqual({ allowed: true });
    });

    it('counts each tenant separately', async () => {
        const { redis } = createFakeRedis();
        for (let i = 0; i < 10; i++) {
            await checkAiSearchRateLimit(redis, 'a', '1.1.1.1', now);
        }
        expect(
            (await checkAiSearchRateLimit(redis, 'a', '1.1.1.1', now)).allowed,
        ).toBe(false);
        expect(
            await checkAiSearchRateLimit(redis, 'b', '1.1.1.1', now),
        ).toEqual({ allowed: true });
    });

    it('sets the expiration of the windows once, on the first question', async () => {
        const { redis, ttls } = createFakeRedis();
        await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now);
        expect([...ttls.values()].sort((a, b) => a - b)).toEqual([
            60, 86400, 86400,
        ]);
        ttls.clear();
        await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now);
        expect(ttls.size).toBe(0);
    });

    it('lets the question through when Redis fails', async () => {
        const redis = {
            multi: () => ({
                incr: jest.fn().mockReturnThis(),
                expire: jest.fn().mockReturnThis(),
                exec: jest.fn().mockRejectedValue(new Error('ECONNREFUSED')),
            }),
        } as unknown as Pick<Redis, 'multi'>;
        expect(
            await checkAiSearchRateLimit(redis, 't', '1.1.1.1', now),
        ).toEqual({ allowed: true });
        expect(mockLoggerError).toHaveBeenCalled();
    });
});
