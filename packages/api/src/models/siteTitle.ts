import { getSiteTitleKey } from './siteTitleKey';

/**
 * Site title set by the admin in the theme configuration.
 * The theme's own default is ignored: it is a placeholder ("Titre a modifier...").
 * Legacy ISTEX configurations store it as `title`.
 */
export const getSiteTitle = (
    themeVariables: Record<string, unknown> = {},
    tenantVariables: Record<string, unknown> = {},
): string | null => {
    const value = tenantVariables[getSiteTitleKey(tenantVariables)];
    if (typeof value !== 'string' || value === themeVariables.siteTitle) {
        return null;
    }
    return value.trim() || null;
};
