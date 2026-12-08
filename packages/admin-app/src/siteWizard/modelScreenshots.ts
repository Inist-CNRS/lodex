import hal2lodex from '../../../../src/app/custom/models/screenshots/hal2lodex.png';
import istexsearch from '../../../../src/app/custom/models/screenshots/istexsearch.webp';
import openalex from '../../../../src/app/custom/models/screenshots/openalex.png';
import thesesFr from '../../../../src/app/custom/models/screenshots/theses-fr.png';

// the picture of the demo site of a catalog model, by model id: bundled with
// the admin, no external link
export const modelScreenshots: Record<string, string | undefined> = {
    hal2lodex,
    istexsearch,
    openalex,
    'theses-fr': thesesFr,
};
