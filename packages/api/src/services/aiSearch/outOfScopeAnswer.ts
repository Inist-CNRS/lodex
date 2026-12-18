import Polyglot from 'node-polyglot';
import { getSiteTitle } from '../../models/siteTitle';
import translations from '../translations';

type SiteNameSources = {
    // the variables of the theme, whose siteTitle is a placeholder
    themeVariables?: Record<string, unknown>;
    // the theme variables the admin set for the instance
    tenantVariables?: Record<string, unknown>;
    // the value of the dataset title field in the published characteristics
    datasetTitle: unknown;
    tenant: string;
};

/**
 * The name of the site, as the public app's getInstanceName gives it: the
 * site title set in the theme, else the title of the dataset, else the tenant.
 */
export const getAiSearchSiteName = ({
    themeVariables,
    tenantVariables,
    datasetTitle,
    tenant,
}: SiteNameSources): string => {
    const siteTitle = getSiteTitle(themeVariables, tenantVariables);
    if (siteTitle) {
        return siteTitle;
    }
    if (typeof datasetTitle === 'string' && datasetTitle.trim()) {
        return datasetTitle.trim();
    }
    return tenant;
};

// the answers are rendered as Markdown with linkify, a citation rule ([uri])
// and a math rule ($, \( … \) and \[ … \], read before the Markdown escapes):
// the site name must show as written. Its ASCII punctuation is escaped, but
// parentheses (\( would open a formula, and they mean nothing alone) and
// brackets, which become entities that the parser decodes.
const escapeMarkdown = (text: string) =>
    text
        .replace(/[!-'*-/:-@\\^-`{-~]/g, '\\$&')
        .replace(/\[/g, '&#91;')
        .replace(/]/g, '&#93;');

/**
 * The answer stored when the rag could not answer from the documents, in the
 * language of the visitor.
 */
export const getOutOfScopeAnswer = (
    language: 'fr' | 'en',
    siteName: string,
) => {
    const polyglot = new Polyglot({
        locale: language,
        phrases: translations.getByLanguage(language),
    });
    return polyglot.t('ai_search_out_of_scope_answer', {
        siteName: escapeMarkdown(siteName),
    });
};
