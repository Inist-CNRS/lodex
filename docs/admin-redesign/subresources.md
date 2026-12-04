# Subresources: creation in one step, one sidebar entry each

Step 6 of the admin redesign, PR 3. Paths are relative to `packages/admin-app/src` (`FC/` is `packages/frontend-common/`).

## Why

The add form is plain, and setting up a subresource takes many clicks. With one subresource of 3 fields, its page title and a link from the main resource, it is about 30 clicks over 4 screens today:

| Step                                                         | Clicks |
| ------------------------------------------------------------ | ------ |
| Sidebar "Subresources" → list → "Add more"                   | 2      |
| Form: Name, Path, Identifier, Save                           | ~5     |
| Each field: menu → "From a column" → column → Add → Save     | ~6 × 3 |
| "Page title" select                                          | 2      |
| Main resource: field "From a subresource", format link, save | ~6     |

## Goals

-   A subresource ready (fields, page title) in about 5 clicks, from one good-looking dialog.
-   Open a subresource in 1 click from the sidebar.
-   The subresource page shows its layout, not a settings form on top of it.

## Non-goals

-   No change to the subresource model or to the API (`/api/subresource`, `/api/field`), except the deletion fix below.
-   No link from the main resource: "From a subresource" stays as it is. A generated link would show raw `uid:/<md5>` values in a list on the public site (`FC/formats/url/link/LinkView.tsx` prints each item as is), and nothing updates or removes it when the subresource changes or is deleted.
-   No change to the field form or to the public site.

## Anti-goals

-   Creating anything the user did not see: every field is listed in the dialog, ticked by default, and can be unticked.
-   Losing an existing feature (see Parity).
-   Restyling a `FC/` component the public site renders (redesign rule 2).

## Approaches

1. Restyle only: the same form in a nicer dialog. Still ~30 clicks.
2. Creation in one step: one dialog creates the subresource, its fields and its page title.
3. **Chosen:** 2, plus one sidebar entry per subresource, which replaces the list page, and a page header with a "Settings" button instead of the form above the grid.

## Design

### Creation panel (`subresource/SubresourcePanel.tsx`, new)

Opened by "New subresource" in the sidebar accordion and by the empty state. A side panel on the right (`ui/SideDrawer`), like the enrichment and precomputed forms, so the field grid stays in view.

```
New subresource
Name         [ authors ]
Column       [ authors ▾ ]   12 items in the first line · id, name, orcid
Fields       ☑ id  ☑ name  ☑ orcid
Page title   [ name ▾ ]
Identifier   [ id ▾ ]        used in the address of each page
                                            [Cancel] [Create]
```

-   **Name:** first, as in the other forms; prefilled with the column name until the user types in it. Required.
-   **Column:** only the columns whose value is an object or a list of objects on an excerpt line (the first such line gives the count and the keys, so an empty first record does not hide the column) (`getKeys` in `SubresourceForm.tsx` is not empty). Each option shows the item count and its keys. A column already used by a subresource is shown disabled with "Already a subresource" (the current duplicate rule: "Une sous-ressource avec ce chemin existe déjà").
-   **Fields:** one checkbox per key, all ticked. Each ticked key becomes a field of the subresource, exactly as "From a column" makes it today: label = the key, `transformers` = `COLUMN(path) → PARSE → GET(key)` (`getTransformers` in `FC/fields/reducer.ts`), `scope: document`, `subresourceId`, `display: true`, positions after the last field of the model, in key order (a taken position would shift every field).
-   **Page title:** a select among the ticked keys, plus "None". Suggested: the first key whose name contains `name`, `title`, `label`, `nom` or `titre`, otherwise "None". Sets `overview: SUBRESOURCE_TITLE` on that field (`PATCH /api/field/overview`, as `fields/SubresourceOverviewSelect.tsx`).
-   **Identifier:** last, being a detail of the address; the keys of the column. Suggested: the first key named `id`, `_id`, `identifier`, `uri` or `key` (any case), otherwise empty. Optional, as today. Reset when the column changes, as today.
-   **Create:** creates the subresource, then the fields one by one, then the page title; then `loadField` once and opens the subresource page. A spinner on the button meanwhile; the panel cannot be closed.
-   **Errors:** if the subresource is not created, the error shows in the panel and nothing else happens. If a later call fails, stop there, open the subresource page, and show which fields or title were not created. No rollback: the subresource and what was created are valid on their own.
-   **Auto-publication:** the field calls go to the API directly, not through `SAVE_FIELD`, so they do not trigger one publication each. At the end, if the dataset is published and auto-publication is on, one `publish()` (as `handleRecomputePublication` in `preview/publication/sagas.ts`).

### Settings panel

The same panel in edit mode, opened by "Settings" on the subresource page: Name, Column, Identifier only (no Fields or Page title, which the page already manages). "Save" disabled while invalid, "Cancel", and "Delete" on the left in red with the current confirm (`DeleteSubresourceButton.tsx`). Saving keeps today's effect: reload of the subresources and a publication recompute (`subresource/sagas.ts`).

### Sidebar (`Sidebar/Sidebar.tsx`)

Under "Layout", the "Subresources" entry becomes an accordion, like "Precomputed data":

```
Main resource
Subresources             2 ^
   authors
   publishers
   + New subresource
Graphs
```

-   One entry per subresource, by name, indented, active on its page and on its field pages.
-   The header toggles the accordion and shows the count; it opens by itself on a subresource page, and is marked active when closed on one.
-   The last entry, "New subresource", opens the creation panel.
-   The same in the mobile drawer.

### Subresource page (`subresource/EditSubresource.tsx`)

-   `PageHeader` with the subresource name as title, a subtitle `column authors · identifier id`, and the actions: "Settings" (outlined), then the field actions it has today (delete selected, "New field").
-   Below, unchanged: the "Page title" card, the field grid, the "Preview" dock.

### Routes (`DisplayRoute.tsx`)

-   `/display/document/subresource`: redirects to the first subresource; with none, an empty state that says what a subresource is, with a "New subresource" button.
-   `/display/document/subresource/add`: removed (the panel has no route); falls into the existing redirect.
-   `/display/document/subresource/:id` and `/:id/edit/:fieldName?`: unchanged.

### Deletion fix (`packages/api/src/models/field.ts`)

`removeBySubresource` uses `deleteOne`: deleting a subresource removes only one of its fields. With every key created by default, each deletion would leave fields behind. It becomes `deleteMany`, with an API test.

### Removed

`subresource/SubresourceList.tsx` (the DataGrid), `AddSubresource.tsx`, `EditSubresourceForm.tsx` and `SubresourceForm.tsx` once the dialog replaces them, with their unused translation keys.

## Parity

| Today                                                                                                      | After                                                         |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Grid Name / Path / Identifier, row click opens                                                             | Sidebar entry by name; path and identifier in the page header |
| Grid toolbar Columns / Filters / Density                                                                   | Dropped: a few rows, nothing to filter                        |
| "Add more"                                                                                                 | "New subresource" in the sidebar, empty state                 |
| Form Name (required), Path (duplicate rejected), Identifier (keys, disabled until a path, reset on change) | Same rules in the panel                                       |
| Create redirects to the new subresource                                                                    | Same                                                          |
| Edit form above the field page                                                                             | "Settings" panel                                              |
| Delete with confirm                                                                                        | In the Settings panel, same confirm                           |

`docs/admin-redesign/parity/layout.md`, section Subresources, is updated with this table.

## Tests

-   Unit: the column filter, the identifier and title suggestions, the field payloads, the create sequence and its stop on error, the sidebar group, `removeBySubresource` removing every field.
-   E2E: `cypress/support/subresource.ts` `createSubresource` goes through the accordion and the panel. The existing cases that add the `name` field by hand untick the fields, so they test what they tested before; one new case keeps the defaults and checks the fields and the title.

## Left to the builder

-   Order and names of the new translation keys (EN and FR, in `src/app/custom/translations.tsv`).
-   Whether the create sequence lives in a saga or in the dialog.
-   The exact look of the column options, within the admin theme.
