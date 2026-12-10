import { DEFAULT_TENANT } from '@lodex/common';
import {
    fromCharacteristic,
    fromFields,
} from '@lodex/frontend-common/sharedSelectors';

// The name of the instance: the site title set in its theme (the header of
// every page, the end of the tab titles), else the title of its dataset,
// else its tenant. Read in the browser only, when it is needed.
// @ts-expect-error TS7006
export const getInstanceName = (state): string => {
    // only set when the admin changed the theme's placeholder
    // @ts-expect-error TS2339
    const siteTitle = window.__SITE_TITLE__;
    if (typeof siteTitle === 'string' && siteTitle.trim()) {
        return siteTitle.trim();
    }
    const titleKey = fromFields.getDatasetTitleFieldName(state);
    const title = titleKey
        ? fromCharacteristic.getCharacteristicsAsResource(state)[titleKey]
        : null;
    if (typeof title === 'string' && title.trim()) {
        return title.trim();
    }
    // @ts-expect-error TS2339
    return window.__TENANT__ || DEFAULT_TENANT;
};
