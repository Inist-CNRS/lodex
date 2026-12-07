// The progress dialog keeps one size, high enough for every step, the
// launch counters and a Retry button: it does not grow while the generation
// runs. A longer content scrolls.
export const GENERATION_DIALOG_PAPER_PROPS = {
    sx: { height: 'min(640px, 90vh)', p: 4 },
};
