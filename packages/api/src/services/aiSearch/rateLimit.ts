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

/**
 * Counts the question and tells whether it may go through (fixed windows).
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

    const windows = [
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
        const incr = redis.multi();
        windows.forEach(({ key }) => incr.incr(key));
        const results = await incr.exec();
        if (!results) {
            throw new Error('Redis transaction aborted');
        }
        const counts = results.map(([error, value]) => {
            if (error) {
                throw error;
            }
            return Number(value);
        });

        // EXPIRE ... NX needs Redis 7 (dev uses Redis 6): set the TTL only
        // when the INCR created the key, so the window stays fixed.
        const created = windows.filter((_, index) => counts[index] === 1);
        if (created.length > 0) {
            try {
                const expire = redis.multi();
                created.forEach(({ key, ttl }) => expire.expire(key, ttl));
                await expire.exec();
            } catch (error) {
                logUnavailable(tenant, error);
            }
        }

        const exceeded = windows.filter(
            ({ limit }, index) => counts[index] > limit,
        );
        if (exceeded.length === 0) {
            return { allowed: true };
        }
        return {
            allowed: false,
            retryAfterSeconds: Math.max(
                ...exceeded.map(({ retryAfterSeconds }) => retryAfterSeconds),
            ),
        };
    } catch (error) {
        logUnavailable(tenant, error);
        return { allowed: true };
    }
}
