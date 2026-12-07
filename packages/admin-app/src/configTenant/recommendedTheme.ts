import { type AvailableTheme } from './useGetAvailableThemes';

// only a theme of this instance can be recommended
export const getRecommendedTheme = (
    theme: string | undefined,
    themes: AvailableTheme[],
) => themes.find(({ value }) => value === theme)?.value;
