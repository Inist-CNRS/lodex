import type { SxProps } from '@mui/material';

// The most lines each information of a resource card shows; 0: no limit.
export type LinesKey = 'title' | 'subtitle' | 'summary' | 'details';
export type Lines = Partial<Record<LinesKey, number>>;

export const LINES_KEYS: LinesKey[] = [
    'title',
    'subtitle',
    'summary',
    'details',
];

export const LINES_CHOICES = [0, 1, 2, 3, 4, 5, 6, 8, 10];

// The search result and accordion cards as they were before the setting.
export const DEFAULT_LINES: Required<Lines> = {
    title: 1,
    subtitle: 0,
    summary: 3,
    details: 1,
};

// A setting left empty (or saved before the setting) takes its default.
export const toLines = (
    lines: Lines | undefined,
    defaults: Required<Lines> = DEFAULT_LINES,
): Required<Lines> =>
    Object.fromEntries(
        LINES_KEYS.map((key) => {
            const value = lines?.[key];
            return [
                key,
                Number.isInteger(value) && value! >= 0 ? value : defaults[key],
            ];
        }),
    ) as Required<Lines>;

// At most `lines` lines, the last one ending with an ellipsis. The text stays
// whole in the page: the title attribute, the unfolded card and the screen
// readers get all of it.
export const clampLines = (lines: number): SxProps =>
    lines > 0
        ? {
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: String(lines),
              overflow: 'hidden',
              overflowWrap: 'anywhere',
          }
        : {};
