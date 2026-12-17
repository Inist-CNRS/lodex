// The citation markers of an AI search answer: `[<uri>]`, or several uris in
// one marker: `[<uri>, <uri>]` (or `;`). Shared by the API, which checks the
// cited uris before storing an answer, and the public app, which turns the
// markers into chips.
const URI = '[a-z][\\w+.-]*:[^[\\],;\\s]+';
const SEPARATOR = '\\s*[,;]\\s*';

// the source of a regex matching one marker; its group 1 is the list of uris
export const AI_SEARCH_CITATION_SOURCE = `\\[(${URI}(?:${SEPARATOR}${URI})*)\\]`;

const SEPARATOR_REGEX = new RegExp(SEPARATOR);

// the uris of a marker's list (group 1 of AI_SEARCH_CITATION_SOURCE)
export const splitCitationUris = (list: string): string[] =>
    list.split(SEPARATOR_REGEX);
