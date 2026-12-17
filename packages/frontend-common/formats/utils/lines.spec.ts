import { clampLines, DEFAULT_LINES, toLines } from './lines';

describe('toLines', () => {
    it('gives the defaults to the lines not set', () => {
        expect(toLines(undefined)).toEqual(DEFAULT_LINES);
        expect(toLines({ title: 4 })).toEqual({ ...DEFAULT_LINES, title: 4 });
    });

    it('keeps 0, no limit', () => {
        expect(toLines({ summary: 0 }).summary).toBe(0);
    });

    it('ignores a value that is not a count of lines', () => {
        expect(
            toLines({ title: -1, summary: 1.5, details: NaN } as never),
        ).toEqual(DEFAULT_LINES);
    });

    it('takes other defaults', () => {
        const defaults = { title: 3, subtitle: 0, summary: 6, details: 0 };
        expect(toLines({ title: 1 }, defaults)).toEqual({
            ...defaults,
            title: 1,
        });
    });
});

describe('clampLines', () => {
    it('clamps to the lines', () => {
        expect(clampLines(2)).toMatchObject({
            display: '-webkit-box',
            WebkitLineClamp: '2',
            overflow: 'hidden',
        });
    });

    it('does not clamp without limit', () => {
        expect(clampLines(0)).toEqual({});
    });
});
