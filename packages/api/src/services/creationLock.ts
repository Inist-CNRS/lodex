import fs from 'fs/promises';
import path from 'path';

import { getUploadDir } from './uploadCancellation';

const LOCK_PATTERN = /^start-instance\.(\d+)\.lock$/;

type CreationLock = {
    // time left before the next creation, 0 when the lock is acquired
    wait: number;
    release?: () => Promise<void>;
};

// A lock on disk, shared by the API processes and kept across their restarts.
// It lasts `interval` from the date of its file. The files are numbered: 'wx'
// lets a single process create the next one, so that an expired lock never has
// to be removed first (two processes could then both remove and create it).
export const acquireCreationLock = async (
    interval: number,
): Promise<CreationLock> => {
    const dir = getUploadDir();
    const getFile = (num: number) =>
        path.join(dir, `start-instance.${num}.lock`);
    const numbers = (await fs.readdir(dir)).flatMap((entry) => {
        const match = LOCK_PATTERN.exec(entry);
        return match ? [Number(match[1])] : [];
    });
    const last = Math.max(0, ...numbers);

    // the file may just have been superseded by another process: 'wx' decides
    const lastDate = await fs.stat(getFile(last)).then(
        (stats) => stats.mtimeMs,
        () => 0,
    );
    const wait = lastDate + interval - Date.now();
    if (wait > 0) {
        return { wait: Math.min(wait, interval) };
    }

    const file = getFile(last + 1);
    try {
        await fs.writeFile(file, '', { flag: 'wx' });
    } catch (error: any) {
        if (error.code === 'EEXIST') {
            return { wait: interval };
        }
        throw error;
    }
    await Promise.all(
        numbers.map((num) => fs.unlink(getFile(num)).catch(() => {})),
    );

    return {
        wait: 0,
        // the file is expired rather than removed: the numbers only increase
        release: () => fs.utimes(file, 0, 0).catch(() => {}),
    };
};
