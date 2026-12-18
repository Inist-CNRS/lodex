import { toPositiveInteger } from './pageSize';
import type { LoadMoreMode } from './types';

// A stored "Maximum number of resources": a positive integer, or undefined
// when it is not set or not valid (no limit).
export const toMaxResources = (value: unknown): number | undefined =>
    toPositiveInteger(
        typeof value === 'string' && value.trim() !== ''
            ? Number(value)
            : value,
    );

// The maximum only applies where the admin shows it: similar resources, or
// another source with "Allow to load more".
export const appliesMaxResources = (
    isSimilar: boolean,
    allowToLoadMore: boolean,
): boolean => isSimilar || allowToLoadMore;

// The mode the next resources show in: the saved one, or the "More results"
// button for a format saved before the modes. With nothing more to load, no
// pagination nor side panel promising the other results.
export const toLoadMoreMode = (
    canLoadMore: boolean,
    saved?: LoadMoreMode,
): LoadMoreMode => (canLoadMore ? saved ?? 'button' : 'button');

// How many resources a field lists: the "More results" pagination and the
// export both stop there. In similarity mode, or when the routine sends no
// usable total, the total is what was received; a total smaller than what
// was received never hides loaded items.
export const getResourcesLimit = ({
    total,
    received,
    maxResources,
    isSimilarityMode,
    allowToLoadMore,
}: {
    total?: number;
    received: number;
    maxResources: unknown;
    isSimilarityMode: boolean;
    allowToLoadMore: boolean;
}): number => {
    // a total sent as a string ("42") still counts; null or "" do not
    const sent =
        total === null || (total as unknown) === '' ? NaN : Number(total);
    const count =
        isSimilarityMode || !Number.isFinite(sent)
            ? received
            : Math.max(sent, received);
    const max = toMaxResources(maxResources);
    return max !== undefined &&
        appliesMaxResources(isSimilarityMode, allowToLoadMore)
        ? Math.min(count, max)
        : count;
};
