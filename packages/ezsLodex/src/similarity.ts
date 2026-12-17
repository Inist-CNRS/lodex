export const parseMinSimilarity = (value: unknown): number | undefined => {
    if (typeof value !== 'number' && typeof value !== 'string') {
        return undefined;
    }
    const normalized =
        typeof value === 'string' ? value.trim().replace(',', '.') : value;
    if (normalized === '') {
        return undefined;
    }
    const number = Number(normalized);
    if (!Number.isFinite(number) || number < 0 || number > 1) {
        return undefined;
    }
    return number;
};

export const DEFAULT_MAX_RESOURCES = 10;

export const parseMaxResources = (value: unknown): number => {
    if (typeof value !== 'number' && typeof value !== 'string') {
        return DEFAULT_MAX_RESOURCES;
    }
    if (typeof value === 'string' && value.trim() === '') {
        return DEFAULT_MAX_RESOURCES;
    }
    const number = Number(value);
    return Number.isInteger(number) && number >= 1
        ? number
        : DEFAULT_MAX_RESOURCES;
};
