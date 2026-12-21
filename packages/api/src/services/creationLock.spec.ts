import fs from 'fs/promises';
import os from 'os';
import path from 'path';

import { acquireCreationLock } from './creationLock';
import { getUploadDir } from './uploadCancellation';

jest.mock('./uploadCancellation', () => ({ getUploadDir: jest.fn() }));

const INTERVAL = 5 * 60 * 1000;

describe('acquireCreationLock', () => {
    let dir: string;

    const ageLocks = async (age: number) => {
        const date = new Date(Date.now() - age);
        for (const file of await fs.readdir(dir)) {
            await fs.utimes(path.join(dir, file), date, date);
        }
    };

    beforeEach(async () => {
        dir = await fs.mkdtemp(path.join(os.tmpdir(), 'creation-lock-'));
        jest.mocked(getUploadDir).mockReturnValue(dir);
    });

    afterEach(async () => {
        await fs.rm(dir, { recursive: true, force: true });
    });

    it('should lock for the whole interval', async () => {
        expect((await acquireCreationLock(INTERVAL)).wait).toBe(0);

        await ageLocks(INTERVAL - 60_000);
        const refused = await acquireCreationLock(INTERVAL);

        expect(refused.release).toBeUndefined();
        expect(Math.ceil(refused.wait / 1000)).toBe(60);
    });

    it('should replace an expired lock', async () => {
        await acquireCreationLock(INTERVAL);
        await ageLocks(INTERVAL);

        expect((await acquireCreationLock(INTERVAL)).wait).toBe(0);
        expect(await fs.readdir(dir)).toStrictEqual(['start-instance.2.lock']);
    });

    it('should give the lock to a single one of simultaneous requests', async () => {
        await acquireCreationLock(INTERVAL);
        await ageLocks(INTERVAL);

        const locks = await Promise.all(
            Array.from({ length: 20 }, () => acquireCreationLock(INTERVAL)),
        );

        expect(locks.filter((lock) => lock.wait === 0)).toHaveLength(1);
    });

    it('should be available again once released', async () => {
        const lock = await acquireCreationLock(INTERVAL);
        await lock.release!();

        expect((await acquireCreationLock(INTERVAL)).wait).toBe(0);
    });
});
