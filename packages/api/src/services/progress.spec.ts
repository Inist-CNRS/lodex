import { Progress } from './progress';
import { ProgressStatus } from '@lodex/common';

describe('Progress', () => {
    const progress = new Progress();
    beforeAll(async () => {
        progress.initialize('lodex_test');
    });

    it('should stop notifying a removed listener', () => {
        const other = new Progress();
        const listener = jest.fn();
        other.addProgressListener(listener);
        other.removeProgressListener(listener);
        other.start('lodex_test', {
            status: ProgressStatus.STARTING,
            target: 10,
        });
        expect(listener).not.toHaveBeenCalled();
    });

    it('should send the last value of a burst at the end of the interval', () => {
        jest.useFakeTimers();
        const other = new Progress();
        const listener = jest.fn();
        other.addProgressListener(listener);
        other.initialize('lodex_test');
        other.start('lodex_test', {
            status: ProgressStatus.ENRICHING,
            target: 18,
        });
        jest.advanceTimersByTime(300);
        listener.mockClear();

        // a batch of 10 rows written at once
        for (let i = 0; i < 10; i++) other.incrementProgress('lodex_test');
        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener.mock.lastCall[0].data.progress).toBe(1);

        jest.advanceTimersByTime(250);
        expect(listener).toHaveBeenCalledTimes(2);
        expect(listener.mock.lastCall[0].data.progress).toBe(10);

        // finished before the end of the interval: no late update
        other.incrementProgress('lodex_test');
        other.incrementProgress('lodex_test');
        other.finish('lodex_test');
        const calls = listener.mock.calls.length;
        jest.advanceTimersByTime(250);
        expect(listener).toHaveBeenCalledTimes(calls);
        jest.useRealTimers();
    });

    // a precomputation waits for the web service, maybe for hours: like an
    // enrichment, it must not block the admin when the page is reloaded
    it('should run a precomputation in the background', () => {
        const other = new Progress();
        other.start('lodex_test', {
            status: ProgressStatus.PRECOMPUTING,
            target: 100,
            type: 'precomputer',
        });
        expect(other.getProgress('lodex_test').isBackground).toBe(true);
    });

    it('should get default Progress', () => {
        expect(progress.getProgress('lodex_test')).toEqual({
            target: undefined,
            progress: undefined,
            symbol: undefined,
            status: ProgressStatus.PENDING,
            isBackground: false,
            label: undefined,
        });
    });

    it('should change status on start if target is 0', () => {
        progress.start('lodex_test', {
            status: ProgressStatus.PUBLISH_DOCUMENT,
            target: 0,
        });

        expect(progress.getProgress('lodex_test')).toEqual({
            target: 0,
            progress: 0,
            status: ProgressStatus.PUBLISH_DOCUMENT,
            symbol: undefined,
            error: null,
            isBackground: true,
            label: undefined,
        });
    });

    it('should allow to follow Progress', () => {
        progress.start('lodex_test', {
            status: ProgressStatus.PUBLISH_DOCUMENT,
            target: 30,
        });

        expect(progress.getProgress('lodex_test')).toEqual({
            target: 30,
            progress: 0,
            status: ProgressStatus.PUBLISH_DOCUMENT,
            symbol: undefined,
            error: null,
            isBackground: true,
            label: undefined,
        });

        progress.incrementProgress('lodex_test', 10);

        expect(progress.getProgress('lodex_test')).toEqual({
            target: 30,
            progress: 10,
            status: ProgressStatus.PUBLISH_DOCUMENT,
            symbol: undefined,
            error: null,
            isBackground: true,
            label: undefined,
        });

        progress.setProgress('lodex_test', 20);

        expect(progress.getProgress('lodex_test')).toEqual({
            target: 30,
            progress: 20,
            status: ProgressStatus.PUBLISH_DOCUMENT,
            symbol: undefined,
            error: null,
            isBackground: true,
            label: undefined,
        });

        progress.incrementProgress('lodex_test', 10);

        expect(progress.getProgress('lodex_test')).toEqual({
            target: 30,
            progress: 30,
            status: ProgressStatus.PUBLISH_DOCUMENT,
            symbol: undefined,
            error: null,
            isBackground: true,
            label: undefined,
        });
    });

    it('should return the symbol if specified one', () => {
        progress.start('lodex_test', {
            status: 'percent',
            target: 100,
            symbol: '%',
        });

        expect(progress.getProgress('lodex_test').symbol).toBe('%');

        progress.incrementProgress('lodex_test');

        expect(progress.getProgress('lodex_test').symbol).toBe('%');
    });

    describe('.throw', () => {
        it('should cancel progress ignoring all further operation until getProgress is called that will throw the error', () => {
            progress.start('lodex_test', {
                status: ProgressStatus.PUBLISH_DOCUMENT,
                target: 30,
            });
            const error = new Error('Boom');
            progress.throw('lodex_test', error);
            progress.incrementProgress('lodex_test');
            progress.finish('lodex_test');

            expect(() => progress.getProgress('lodex_test')).toThrow(error);

            expect(progress.getProgress('lodex_test')).toEqual({
                error: null,
                progress: 0,
                status: 'PENDING',
                symbol: undefined,
                target: 30,
                isBackground: false,
                label: undefined,
            });
        });

        // a failed upload must close the dialog the admin sees, without
        // consuming the error kept for the next getProgress
        it('should tell the listeners the task stopped and keep the error', () => {
            const other = new Progress();
            const listener = jest.fn();
            other.start('lodex_test', {
                status: ProgressStatus.UPLOADING_DATASET,
                target: 100,
            });
            other.addProgressListener(listener);
            const error = new Error('Boom');
            other.throw('lodex_test', error);

            expect(listener).toHaveBeenCalledWith({
                room: 'lodex_test-progress',
                data: { status: ProgressStatus.PENDING },
            });
            expect(() => other.getProgress('lodex_test')).toThrow(error);
        });
    });
});
