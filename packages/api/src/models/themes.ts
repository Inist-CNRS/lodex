import config from 'config';
import path from 'path';
import getLogger from '../services/logger';
import { REPO_ROOT } from '../paths';
import defaultMuiTheme from '../../../../src/app/custom/themes/default/defaultTheme';
import { cloneDeep, merge } from 'lodash';

import fs from 'fs/promises';

// --- Global variable for the Theme system
export const THEMES_VERSION = '7';
export const THEMES_FOLDER = path.join(REPO_ROOT, 'src/app/custom/themes');

// --- Global function for the Theme system
const logger = getLogger();

// --- TypeScript without TypeScript (Required an ide with TypeScript support)
/**
 * @typedef {Partial<import('@mui/material/styles').Theme>} MuiTheme
 */

/**
 * @typedef {Object} ThemeConfig - Theme config file
 * @property {string} version - Version of the LODEX theme system
 * @property {{
 *     fr: string;
 *     en: string
 * }} name - Name of the theme
 * @property {{
 *     fr: string;
 *     en: string
 * }} description - Short description about the theme
 * @property {{
 *     files: {
 *         index: string;
 *         palette: string;
 *     };
 *     variables?: Record<string, string>
 * }} configuration - Optional option for the theme system
 */

/**
 * @typedef {Object} ThemeEntry - Theme object use to store the theme
 * @property {{
 *     fr: string;
 *     en: string
 * }} name - Name of the theme
 * @property {{
 *     fr: string;
 *     en: string
 * }} description - Short description about the theme
 * @property {string} index - Html index file location
 * @property {MuiTheme} muiTheme - Mui theme
 * @property {boolean} hasIndex - indicate if the theme have an index file
 * @property {object} customTemplateVariables - Default value of custom variables use in the ejs template
 */

/**
 * @typedef {Object} ThemeDescription
 * @property {string} value - ID of the theme
 * @property {{
 *     fr: string;
 *     en: string
 * }} name - Name of the theme
 * @property {{
 *     fr: string;
 *     en: string
 * }} description - Short description about the theme
 */

// --- Theme storage
/**
 * @type {Map<string, ThemeEntry>}
 */
const loadedThemes = new Map();

// --- Theme accessing
/**
 * @param theme
 * @returns {ThemeEntry}
 */
export const getTheme = (theme = 'default') => {
    return loadedThemes.get(theme);
};

/**
 * @returns {ThemeDescription[]}
 */
export const getAvailableThemes = () => {
    const toReturn: any = [];
    loadedThemes.forEach((theme: any, value: any) => {
        if (value === 'istex-legacy') {
            return;
        }
        toReturn.push({
            value,
            name: theme.name,
            description: theme.description,
            defaultVariables: theme.customTemplateVariables,
            // the main colors of the theme, to preview it in the admin
            palette: {
                primary: theme.muiTheme.palette?.primary?.main,
                secondary: theme.muiTheme.palette?.secondary?.main,
                info: theme.muiTheme.palette?.info?.main,
                background: theme.muiTheme.palette?.background?.default,
            },
        });
    });
    return toReturn;
};

export const getThemeFile = (theme: any, file: any) => {
    return path.resolve(THEMES_FOLDER, theme, file);
};

// --- Theme initialisation
const init = async () => {
    // Default theme
    const allowedThemes: string[] = config.get('themes');
    const themes: string[] = Array.from(
        new Set([...allowedThemes.filter(Boolean), 'default']),
    );

    // Load custom themes
    for (const theme of themes) {
        try {
            /**
             * @type {ThemeConfig}
             */
            const themeConfig = JSON.parse(
                await fs.readFile(
                    getThemeFile(theme, 'lodex-theme.json'),
                    'utf8',
                ),
            );

            if (themeConfig.version !== THEMES_VERSION) {
                themeConfig.description = {
                    fr: themeConfig.description.fr + ' (thème obsolète)',
                    en: themeConfig.description.en + ' (outdated theme)',
                };

                logger.warn(
                    `The ${theme} theme version may not be compatible with the current LODEX version.`,
                );
                logger.warn(
                    `Expected theme version: ${THEMES_VERSION}, current version: ${themeConfig.version}.`,
                );
                logger.warn(
                    'LODEX may attempt to load this theme. Please note that if you use this theme, it may cause visual problems.',
                );
            }

            let hasIndex = false;
            let indexLocation = getThemeFile('default', 'index.ejs');
            if (themeConfig?.configuration?.files?.index) {
                const unVerifiedIndexLocation = getThemeFile(
                    theme,
                    themeConfig.configuration.files.index,
                );

                try {
                    await fs.access(unVerifiedIndexLocation, fs.constants.R_OK);
                    indexLocation = unVerifiedIndexLocation;
                    hasIndex = true;
                } catch (_) {
                    logger.warn(
                        `The declared index file from ${theme} do not exists`,
                    );
                }
            }

            let muiTheme = cloneDeep(defaultMuiTheme);
            if (themeConfig?.configuration?.files?.palette) {
                const unVerifiedMuiTheme = getThemeFile(
                    theme,
                    themeConfig.configuration.files.palette,
                );

                try {
                    await fs.access(unVerifiedMuiTheme, fs.constants.R_OK);
                    muiTheme = merge(
                        muiTheme,
                        (await import(unVerifiedMuiTheme)).default,
                    );
                } catch (error) {
                    // palette files are loaded by node: relative imports need their .js extension
                    logger.warn(
                        `Unable to load the declared palette file from ${theme}, the default palette is used`,
                        error,
                    );
                }
            }

            let customTemplateVariables = {};
            if (themeConfig?.configuration?.variables) {
                customTemplateVariables = themeConfig.configuration.variables;
            }

            loadedThemes.set(theme, {
                name: themeConfig.name,
                description: themeConfig.description,
                index: indexLocation,
                muiTheme,
                customTemplateVariables,
                hasIndex,
            });
        } catch (e) {
            logger.error(`unable to load ${theme} theme!`);
            logger.error(e);
        }
    }
};

init().then(() => {
    logger.info('Theme initialization finished');
});
