import type { DisplayedFieldKey, ResourcesListArgs } from './types';

// The routine parameter carrying the name of each displayed field.
const DISPLAYED_FIELD_PARAMS: Record<DisplayedFieldKey, string> = {
    title: 'titleField',
    subtitle: 'subtitleField',
    summary: 'summaryField',
    detail1: 'detail1Field',
    detail2: 'detail2Field',
};

const DISPLAYED_FIELD_KEYS = Object.keys(
    DISPLAYED_FIELD_PARAMS,
) as DisplayedFieldKey[];

/**
 * Rebuilds the routine params from the displayed information settings.
 * Toggle off: every field is sent, '' for the ones not chosen (the routine
 * then displays nothing for them). Otherwise no field is sent, and the
 * routine uses the search syndication.
 */
export const toDisplayedFieldParams = <A extends ResourcesListArgs>(
    args: A,
): A => {
    const params: Record<string, unknown> = { ...args.params };
    DISPLAYED_FIELD_KEYS.forEach((key) => {
        delete params[DISPLAYED_FIELD_PARAMS[key]];
    });

    if (args.useSearchSyndication === false) {
        DISPLAYED_FIELD_KEYS.forEach((key) => {
            params[DISPLAYED_FIELD_PARAMS[key]] =
                args.displayedFields?.[key] ?? '';
        });
    }

    return { ...args, params };
};

export const hasDisplayedField = (args: ResourcesListArgs): boolean =>
    DISPLAYED_FIELD_KEYS.some((key) => !!args.displayedFields?.[key]);

// With the toggle off, at least one field must be chosen.
export const isValidDisplayedInfoArgs = (args: ResourcesListArgs): boolean =>
    args.useSearchSyndication !== false || hasDisplayedField(args);

type Entry = Partial<Record<DisplayedFieldKey, string>>;

// Some routines (vsearch-precomputed, custom ones) return the raw field
// values: a list is joined, a number shown, anything else (an object) left
// out, as React cannot render it.
const toText = (value: unknown): string | undefined => {
    if (typeof value === 'string') {
        return value;
    }
    if (typeof value === 'number') {
        return String(value);
    }
    if (Array.isArray(value)) {
        return value.map(toText).filter(Boolean).join(', ');
    }
    return undefined;
};

/**
 * What a card shows for a resource returned by the routine. A format saved
 * before the setting, or fed by a routine that is not a Lodex resource
 * routine, keeps the title and the description only. The cards show n/a for
 * an empty title.
 */
export const getDisplayedInfo = (
    entry: Record<DisplayedFieldKey, unknown> | Entry,
    {
        useSearchSyndication,
        isKnownSource,
    }: { useSearchSyndication?: boolean; isKnownSource: boolean },
): Entry => {
    const keys: DisplayedFieldKey[] =
        isKnownSource && useSearchSyndication !== undefined
            ? ['title', 'summary', 'subtitle', 'detail1', 'detail2']
            : ['title', 'summary'];
    return Object.fromEntries(
        keys.map((key) => [key, toText(entry[key as keyof typeof entry])]),
    );
};

// Shared by the grid and the accordion. initialArgs are applied when the
// format is chosen in the dialog, and under the saved args when the dialog
// reopens it, never at display time: a format saved before the setting keeps
// the title and description display until an admin saves it again.
export const displayedInfoFormatOptions = {
    initialArgs: { useSearchSyndication: true },
    isValidArgs: isValidDisplayedInfoArgs,
};
