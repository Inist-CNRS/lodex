import { AsyncLocalStorage, createHook } from 'node:async_hooks';
import { performance } from 'node:perf_hooks';

// What the API is working on (a request, a queue job), named in the reports
const blockedContext = new AsyncLocalStorage<string>();

export const runInBlockedContext = <T>(label: string, fn: () => T): T =>
    blockedContext.run(label, fn);

// For what outlives the request or job that creates it (connection pools,
// queues): its callbacks would report blocks under that request's name.
export const runOutsideBlockedContext = <T>(fn: () => T): T =>
    blockedContext.exit(fn);

/**
 * Reports each callback that keeps the event loop longer than `threshold` ms,
 * with the request or job it ran for. It only times the callbacks: keeping a
 * stack for each async resource, as blocked-at did, made an ezs publication 20
 * times slower (1.1 million async resources for 469 documents).
 */
export const startBlockedMonitor = (
    threshold: number,
    onBlocked: (time: number, context: string) => void,
) => {
    const starts: number[] = [];
    const hook = createHook({
        before() {
            starts.push(performance.now());
        },
        after() {
            const start = starts.pop();
            if (start === undefined) {
                return;
            }
            const time = performance.now() - start;
            if (time <= threshold) {
                return;
            }
            // A callback run inside another one (runInAsyncScope): the
            // enclosing callbacks must not report this block a second time.
            for (let i = 0; i < starts.length; i++) {
                starts[i] += time;
            }
            // an error thrown from an async hook kills the process
            try {
                onBlocked(
                    time,
                    blockedContext.getStore() ?? 'outside any request or job',
                );
            } catch {
                // the report must never stop the API
            }
        },
    });
    hook.enable();
    return () => hook.disable();
};
