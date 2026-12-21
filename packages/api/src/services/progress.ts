import { ProgressStatus } from '@lodex/common';

const MIN_EMIT_INTERVAL_MS = 250;

export class Progress {
    listeners = [];
    // per tenant, the update sent at the end of a throttled interval
    private trailingEmits = new Map<string, ReturnType<typeof setTimeout>>();

    initialize(tenant: any) {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        if (this[tenant]) {
            return;
        }
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant] = {
            status: ProgressStatus.PENDING,
            lastEmitAt: 0,
        };
    }

    start(tenant: any, { status, target, symbol, label, subLabel, type }: any) {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        if (!this[tenant]) {
            this.initialize(tenant);
        }
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].status = status;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].target = target;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].progress = 0;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].symbol = symbol;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].label = label;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].error = null;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].type = type;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].subLabel = subLabel;
        this.emitNow(tenant);
    }

    finish(tenant: any) {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        if (!this[tenant] || this[tenant].status === ProgressStatus.ERROR) {
            return;
        }
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].status = ProgressStatus.PENDING;
        this.emitNow(tenant);
    }

    throw(tenant: any, error: any) {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].status = ProgressStatus.ERROR;
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].error = error;
        // closes the admin dialog; not via getProgress, which would consume the error
        this.listeners.forEach((listener: any) =>
            listener({
                room: `${tenant}-progress`,
                data: { status: ProgressStatus.PENDING },
            }),
        );
    }

    incrementProgress(tenant: any, progress = 1) {
        if (
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].status === ProgressStatus.PENDING ||
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].status === ProgressStatus.ERROR
        ) {
            return;
        }
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].progress += progress;

        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        const isComplete = this[tenant].progress >= this[tenant].target;
        this.notifyListenersThrottled(tenant, isComplete);
    }

    setProgress(tenant: any, progress: any) {
        if (
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].status === ProgressStatus.PENDING ||
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].status === ProgressStatus.ERROR
        ) {
            return;
        }

        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].progress = progress;
        this.emitNow(tenant);
    }

    // unlike getProgress, never throws nor clears a pending error
    getStatus(tenant: string): string | undefined {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        return this[tenant]?.status;
    }

    getProgress(tenant: any) {
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        if (this[tenant].status === ProgressStatus.ERROR) {
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            const error = this[tenant].error;
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].error = null;
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            this[tenant].status = ProgressStatus.PENDING;
            throw error;
        }

        return {
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            status: this[tenant].status,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            target: this[tenant].target,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            progress: this[tenant].progress,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            symbol: this[tenant].symbol,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            error: this[tenant].error,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            label: this[tenant].label,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            subLabel: this[tenant].subLabel,
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            type: this[tenant].type,
            isBackground: [
                ProgressStatus.PUBLISH_DOCUMENT,
                ProgressStatus.UNPUBLISH_DOCUMENT,
                ProgressStatus.ENRICHING,
                ProgressStatus.PRECOMPUTING,
                ProgressStatus.PUBLISH_FACET,
                ProgressStatus.CREATE_INDEX,
                ProgressStatus.SAVING_DATASET,
                ProgressStatus.INDEXATION,
                // @ts-expect-error TS(2339): Property 'includes' does not exist on type '{}'.
            ].includes(this[tenant].status),
        };
    }

    addProgressListener = (listener: any) => {
        // @ts-expect-error TS(2339): Property 'push' does not exist on type '{}'.
        this.listeners.push(listener);
    };

    removeProgressListener = (listener: any) => {
        // @ts-expect-error TS(2339): Property 'indexOf' does not exist on type '{}'.
        const index = this.listeners.indexOf(listener);
        if (index !== -1) {
            this.listeners.splice(index, 1);
        }
    };

    notifyListeners = (tenant: any) => {
        this.listeners.forEach((listener: any) =>
            listener({
                room: `${tenant}-progress`,
                data: this.getProgress(tenant),
            }),
        );
    };

    private emitNow(tenant: any): void {
        clearTimeout(this.trailingEmits.get(tenant));
        this.trailingEmits.delete(tenant);
        // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
        this[tenant].lastEmitAt = Date.now();
        this.notifyListeners(tenant);
    }

    private notifyListenersThrottled(tenant: any, force: boolean): void {
        const wait =
            // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
            MIN_EMIT_INTERVAL_MS - (Date.now() - this[tenant].lastEmitAt);
        if (force || wait <= 0) {
            this.emitNow(tenant);
            return;
        }
        // Rows often come in bursts (a batch written at once): without this,
        // only the first row of each burst was sent, and the progress seemed
        // stuck until the next burst
        if (!this.trailingEmits.has(tenant)) {
            this.trailingEmits.set(
                tenant,
                setTimeout(() => {
                    this.trailingEmits.delete(tenant);
                    // @ts-expect-error TS(7053): Element implicitly has an 'any' type because expre... Remove this comment to see the full error message
                    const { status } = this[tenant];
                    // finished or failed meanwhile: nothing left to send
                    if (
                        status !== ProgressStatus.PENDING &&
                        status !== ProgressStatus.ERROR
                    ) {
                        this.emitNow(tenant);
                    }
                }, wait),
            );
        }
    }
}

export default new Progress();
