import { createHash } from 'node:crypto';
import config from 'config';

import getLogger from './logger';
import { getAiSearchRedis } from './aiSearch/rateLimit';

const DAY_SECONDS = 86400;

// Per-identity daily quota, in Redis so it is shared by the API processes
// (unlike an in-memory map). The identity (eppn or email) is hashed first:
// it is personal data and must not sit in Redis in clear.
const quotaKey = (author: string, now: Date) => {
    const day = Math.floor(Math.floor(now.getTime() / 1000) / DAY_SECONDS);
    const id = createHash('sha256').update(author).digest('hex');
    return `start-instance:author:${id}:d:${day}`;
};

export const getAuthorDailyLimit = (): number =>
    Number(config.get('startInstanceMaxPerAuthorPerDay'));

// Reads the count without consuming anything, so the caller can refuse an
// over-quota author before he takes the global creation lock.
// Fails open: when Redis is down the global on-disk lock still throttles.
export const checkAuthorDailyQuota = async (
    author: string,
    now: Date = new Date(),
): Promise<{ allowed: true } | { allowed: false; limit: number }> => {
    const limit = getAuthorDailyLimit();
    if (!Number.isFinite(limit) || limit <= 0) {
        return { allowed: true };
    }
    try {
        const count = Number(
            await getAiSearchRedis().get(quotaKey(author, now)),
        );
        if (Number.isNaN(count) || count < limit) {
            return { allowed: true };
        }
        return { allowed: false, limit };
    } catch (error) {
        getLogger().error(
            `Start instance quota unavailable, letting the creation through: ${
                error instanceof Error ? error.message : String(error)
            }`,
        );
        return { allowed: true };
    }
};

// Counts one creation. Called once the global lock is held and the name is
// free, so only real creations consume the quota. The window is fixed: the
// TTL is set when the INCR creates the key (EXPIRE ... NX needs Redis 7).
export const consumeAuthorDailyQuota = async (
    author: string,
    now: Date = new Date(),
): Promise<void> => {
    const limit = getAuthorDailyLimit();
    if (!Number.isFinite(limit) || limit <= 0) {
        return;
    }
    const key = quotaKey(author, now);
    try {
        const redis = getAiSearchRedis();
        const count = await redis.incr(key);
        if (count === 1) {
            await redis.expire(key, DAY_SECONDS).catch((error: unknown) => {
                getLogger().error(
                    `Start instance quota TTL not set: ${
                        error instanceof Error ? error.message : String(error)
                    }`,
                );
            });
        }
    } catch (error) {
        getLogger().error(
            `Start instance quota unavailable, creation not counted: ${
                error instanceof Error ? error.message : String(error)
            }`,
        );
    }
};
