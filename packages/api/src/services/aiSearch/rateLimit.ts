import config from 'config';
import Redis from 'ioredis';
import getLogger from '../logger';

export type RateLimitResult =
    | { allowed: true }
    | { allowed: false; retryAfterSeconds: number };

type RateLimitConfig = {
    perIpPerMinute: number;
    perIpPerDay: number;
    perTenantPerDay: number;
};

const MINUTE_SECONDS = 60;
const DAY_SECONDS = 86400;
const ERROR_LOG_INTERVAL_MS = 60_000;

let redisClient: Redis | undefined;

export function getAiSearchRedis(): Redis {
    if (!redisClient) {
        // Fail fast when Redis is down: the question must not wait for the
        // ioredis retries and offline queue before failing open.
        const client = new Redis(config.get<string>('redis.url'), {
            maxRetriesPerRequest: 1,
            commandTimeout: 1000,
        });
        let lastErrorLog = 0;
        client.on('error', (error: Error) => {
            const now = Date.now();
            if (now - lastErrorLog < ERROR_LOG_INTERVAL_MS) {
                return;
            }
            lastErrorLog = now;
            getLogger().error(`AI search Redis error: ${error.message}`);
        });
        redisClient = client;
    }
    return redisClient;
}

const logUnavailable = (tenant: string, error: unknown) =>
    getLogger(tenant).error(
        `AI search rate limit unavailable, letting the question through: ${
            error instanceof Error ? error.message : String(error)
        }`,
    );

type Window = {
    key: string;
    ttl: number;
    limit: number;
    retryAfterSeconds: number;
};

// INCR, then the TTL only when the INCR created the key, so the window stays
// fixed (EXPIRE ... NX needs Redis 7, dev uses Redis 6)
const increment = async (
    redis: Pick<Redis, 'multi'>,
    tenant: string,
    { key, ttl }: Window,
): Promise<number> => {
    const results = await redis.multi().incr(key).exec();
    if (!results) {
        throw new Error('Redis transaction aborted');
    }
    const [error, value] = results[0];
    if (error) {
        throw error;
    }
    const count = Number(value);
    if (count === 1) {
        try {
            await redis.multi().expire(key, ttl).exec();
        } catch (expireError) {
            logUnavailable(tenant, expireError);
        }
    }
    return count;
};

/**
 * Counts the question and tells whether it may go through (fixed windows).
 * The windows are counted in order, per IP first, and the first one exceeded
 * stops the count: a refused question never uses the instance's quota, so a
 * single visitor cannot exhaust it for everyone.
 * Fails open: if Redis is unreachable the question goes through.
 */
export async function checkAiSearchRateLimit(
    redis: Pick<Redis, 'multi'>,
    tenant: string,
    ip: string,
    now: Date = new Date(),
): Promise<RateLimitResult> {
    const limits = config.get<RateLimitConfig>('aiSearch.rateLimit');
    const seconds = Math.floor(now.getTime() / 1000);
    const minute = Math.floor(seconds / MINUTE_SECONDS);
    const day = Math.floor(seconds / DAY_SECONDS);

    const windows: Window[] = [
        {
            key: `ai-search:${tenant}:ip:${ip}:m:${minute}`,
            ttl: MINUTE_SECONDS,
            limit: limits.perIpPerMinute,
            retryAfterSeconds: (minute + 1) * MINUTE_SECONDS - seconds,
        },
        {
            key: `ai-search:${tenant}:ip:${ip}:d:${day}`,
            ttl: DAY_SECONDS,
            limit: limits.perIpPerDay,
            retryAfterSeconds: (day + 1) * DAY_SECONDS - seconds,
        },
        {
            key: `ai-search:${tenant}:d:${day}`,
            ttl: DAY_SECONDS,
            limit: limits.perTenantPerDay,
            retryAfterSeconds: (day + 1) * DAY_SECONDS - seconds,
        },
    ];

    try {
        for (const window of windows) {
            if ((await increment(redis, tenant, window)) > window.limit) {
                return {
                    allowed: false,
                    retryAfterSeconds: window.retryAfterSeconds,
                };
            }
        }
        return { allowed: true };
    } catch (error) {
        logUnavailable(tenant, error);
        return { allowed: true };
    }
}
