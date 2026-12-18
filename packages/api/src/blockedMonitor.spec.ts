import { AsyncResource } from 'node:async_hooks';
import {
    runInBlockedContext,
    runOutsideBlockedContext,
    startBlockedMonitor,
} from './blockedMonitor';

const OUTSIDE = 'outside any request or job';

const spin = (ms: number) => {
    const end = Date.now() + ms;
    while (Date.now() < end);
};

const runInTimer = (fn: () => void) =>
    new Promise<void>((resolve) =>
        setTimeout(() => {
            fn();
            resolve();
        }, 0),
    );

describe('startBlockedMonitor', () => {
    let stop: () => void;
    const onBlocked = jest.fn();
    // the hook sees every callback of the process, Jest's own included: only
    // look at the reports of the test's context
    const durationsIn = (context: string) =>
        onBlocked.mock.calls
            .filter(([, reported]) => reported === context)
            .map(([time]) => time);

    beforeEach(() => {
        onBlocked.mockClear();
        stop = startBlockedMonitor(20, onBlocked);
    });

    afterEach(() => stop());

    it('reports a blocking callback with the context it ran in', async () => {
        await runInBlockedContext('job publisher #1 (default)', () =>
            runInTimer(() => spin(40)),
        );

        const durations = durationsIn('job publisher #1 (default)');
        expect(durations).toHaveLength(1);
        // Date.now() ticks by the millisecond: the spin can last a bit less
        expect(durations[0]).toBeGreaterThan(35);
    });

    it('names a blocking callback that ran outside any context', async () => {
        await runInTimer(() => spin(40));

        expect(durationsIn(OUTSIDE)).not.toHaveLength(0);
    });

    it('does not report a callback shorter than the threshold', async () => {
        await runInBlockedContext('GET /api/field', () => runInTimer(() => {}));

        expect(durationsIn('GET /api/field')).toHaveLength(0);
    });

    it('reports a block of nested callbacks once', async () => {
        await runInBlockedContext('job import #2 (default)', () =>
            runInTimer(() =>
                new AsyncResource('nested').runInAsyncScope(() => spin(40)),
            ),
        );

        expect(durationsIn('job import #2 (default)')).toHaveLength(1);
    });

    it('does not name what runs outside the context', async () => {
        await runInBlockedContext('POST /api/upload', () =>
            runOutsideBlockedContext(() => runInTimer(() => spin(40))),
        );

        expect(durationsIn('POST /api/upload')).toHaveLength(0);
        expect(durationsIn(OUTSIDE)).not.toHaveLength(0);
    });
});
