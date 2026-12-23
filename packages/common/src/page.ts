import deburr from 'lodash/deburr';

/** classic: the values of the fields, summary: one tile per field */
export type PageLayout = 'classic' | 'summary';

export type Page = {
    _id: string;
    name: string;
    slug: string;
    visible: boolean;
    /** none on the pages created before this choice: classic */
    layout?: PageLayout;
    /** Shows the search bar and the facets, which filter the charts of the page */
    searchAndFacets?: boolean;
};

const SLUG_FORMAT = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// First segments of the URLs already served by the site or the server
const RESERVED_SLUGS = [
    'resource',
    'graph',
    'search',
    'advanced',
    'ai-search',
    'ark',
    'uid',
    'api',
    'instance',
    'instances',
    'embedded',
    'webhook',
];

// Matched by the server and the site without looking at what follows: '/admin'
// and '/404' in controller/front.tsx and controller/index.ts, '/login' in
// Routes.tsx
const RESERVED_PATTERN = /^admin|^login|404/;

export const slugify = (name: string) =>
    deburr(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

/** The translation key of what is wrong with the slug, if anything */
export const getSlugError = (slug: string) => {
    if (!SLUG_FORMAT.test(slug)) {
        return 'page_slug_invalid';
    }
    if (RESERVED_SLUGS.includes(slug) || RESERVED_PATTERN.test(slug)) {
        return 'page_slug_reserved';
    }
    return undefined;
};
