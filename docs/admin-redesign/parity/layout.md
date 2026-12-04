# Parity: layout pages, search and facets, subresources

Step 6. Paths are relative to `packages/admin-app/src` (`FC/` is `packages/frontend-common/`).

E2E: `publication.cy.ts`, `home_page.cy.ts`, `search.cy.ts`, `subresource.cy.ts`, `graph_page.cy.ts`, `admin_display.cy.ts` (support: `cypress/support/fields.ts`, `subresource.ts`, `adminNavigation.ts`).

## Routes

-   [x] `/display` redirects to `/display/dataset` — Display.tsx (Display.spec.tsx)
-   [x] "Page d'accueil" `/display/dataset`, "Ressource principale" `/display/document/main`, "Sous-ressources" `/display/document/subresource` (`/:id`; `/add` removed, see Subresources), "Graphiques" `/display/graphic`, "Recherche et facettes" `/display/search` — DisplayRoute.tsx, Display.tsx
-   [x] Unknown routes under `document` redirect to `/main` — DisplayRoute.tsx (Display.spec.tsx)

## Field page

-   [x] Tabs "Page" and "Données publiées" → one page: the grid, and the preview in the bottom dock ("Aperçu", closed by default; computed on the first import lines, so it works before publishing; on the home page one row per field, its value on the right) — fields/FieldsEdit.tsx
-   [x] Page title with its icon ("Page d'accueil", "Ressource principale", "Graphiques"); none on a subresource page, under its form; hint "Glissez un champ pour le déplacer…"
-   [x] Home only: "Titre" and "Description" selects in the card "Titre et description du site", with what they are used for ("Aucun" option, saves the overview, reloads) — fields/DatasetOverviewSelect.tsx
-   [x] Subresource only: "Titre" select in the card "Titre des pages" — fields/SubresourceOverviewSelect.tsx
-   [x] "Nouveau champ" (home and graphs), disabled while loading, goes to `edit/new` — fields/AddFieldButton.tsx
-   [x] Resource pages: split button "Nouveau champ" with "Champ vierge" and "Depuis une colonne", now with a one-line description each (`data-testid=add-field-dropdown`), disabled while loading, closes on click-away — fields/FieldAddDropdownButton.tsx
-   [x] "Depuis une colonne": the excerpt with one button per column → a dialog with a column autocomplete (`#add-field-column`; the keys of the subresource value on a subresource page), "Annuler" / "Ajouter"; opens the field form prefilled with that column, as before — fields/AddFromColumnDialog.tsx
-   [x] "Supprimer le(s) champ(s) sélectionné(s)" when fields are selected, now red, spinner while deleting; pluralized confirm listing the fields, "Annuler" / "Supprimer" (autofocus); reloads — fields/DeleteFieldsButton.tsx
-   [x] "%{smart_count} champ(s) ajouté(s)" counter → "N champs affichés · M masqués · calculé sur les N premières lignes" next to "Aperçu" in the dock, with the preview spinner (`.publication-preview-is-computing`)
-   [x] Empty state "Configurez votre affichage…" → "Aucun champ pour l'instant" with the "Nouveau champ" button in it (`ui/EmptyState.tsx`)

## Field grid

-   [x] 10 columns; drag to reorder (saves positions) — fields/FieldGrid.tsx
-   [x] Resize in 10% steps, saved silently; the width is shown on the card ("50 %")
-   [x] Click opens the field form; clicks blocked 200 ms after a drag or resize and while loading
-   [x] Clicking `[name]` copies the identifier (tooltip "Copier l'identifiant du champ"), toast "L'identifiant de champ a été copié dans le presse papier"
-   [x] Selection checkbox "Sélectionner le champ"; selected card bordered blue
-   [x] Annotation-disabled icon "Les annotations sont désactivées sur ce champ"
-   [x] "légende %{field}": a tag next to the label, sentence in its tooltip, when the field captions another
-   [x] Internal-scope icons and internal name: a tag next to the label
-   [x] Drag handle, "Dupliquer le champ", "Configurer le champ" (disabled while loading), now always visible instead of on hover; toasts "Champ dupliqué" / "Erreur lors de la duplication du champ"
-   [x] Hidden field: dashed border, 0.7 opacity
-   [x] A new field is scrolled into view
-   [x] Card on one line when wide enough (360 px of content), actions below the label otherwise; every row one line tall unless a card is too narrow, instead of a fixed 120 px
-   [x] New: on phones, up/down arrows instead of the drag handle (the drag is off there, it fights the scroll); saved as a drag; the hint says so — fields/FieldGrid.tsx (`moveItem`), fields/FieldsEdit.tsx

## "Aperçu" (dock)

-   [x] Read-only table of published lines; headers with label, `(name)`, hidden icon, "légende…", "Composé de %{fields}", internal icons and name; long text truncated — preview/publication/PublicationPreview.tsx, preview/Excerpt.tsx
-   [x] Refreshed after a field save or delete — preview/publication/sagas.ts, preview/field/sagas.ts

## Search and facets

Redesigned as in the mockup: page header "Recherche et facettes" with "Chaque modification est enregistrée", one card per section with what it is for — Search/SearchForm.tsx

-   [x] "Champs de recherche": multi-select "Rechercher dans les champs", "Effacer"; saved at once; toast "Erreur lors de la mise à jour des champs de recherche" — Search/SearchForm.tsx
-   [x] "Facettes": checkbox list of resource fields, saves `isFacet`; on error toast "Erreur lors de la mise à jour des facettes" and rollback; now with the number of facets in the title
-   [x] "Syndication de recherche": "Titre de la ressource", "Sous-titre", "Description de la ressource", "Premier détail…", "Second détail…" — Search/usePatchFieldOverview.ts
-   [x] "Champ de tri de la ressource" (limited to the syndication fields), "Ordre de tri" "Ascendant" / "Descendant" — Search/usePatchSortField.ts, usePatchSortOrder.ts
-   [x] Loading after 100 ms; sort order disabled while pending; toast "Erreur lors de la mise à jour de la syndication"

## Subresources

Redesigned (see [subresources.md](../subresources.md)): the subresources in a sidebar accordion, creation and settings in one side panel.

-   [x] Grid "Nom", "Chemin", "Identifiant", row click opens → one entry per subresource, by name, in the "Sous-ressources" accordion of the sidebar; column and identifier in the page header — Sidebar/Sidebar.tsx, subresource/EditSubresource.tsx
-   [x] Grid toolbar "Colonnes", "Filtres", "Densité" → dropped: a few rows, nothing to filter
-   [x] "Ajouter" → "Nouvelle sous-ressource", last entry of the accordion, and the button of the empty state — Sidebar/Sidebar.tsx, subresource/SubresourceIndex.tsx
-   [x] Form "Nom" (required), "Chemin" → "Colonne" (only the columns holding objects; one already used is disabled "Déjà une sous-ressource", the duplicate rule), "Identifiant" (keys of the column, reset when it changes, now suggested) — subresource/SubresourcePanel.tsx
-   [x] New: on creation, one field per key of the column (ticked by default) and the page title (suggested), created with the subresource — subresource/sagas.ts
-   [x] "Annuler"; "Sauvegarder" → "Créer" / "Enregistrer", disabled while invalid
-   [x] Create redirects to the new subresource
-   [x] Edit form above the field page → "Réglages" button in the page header, same side panel without the fields; update still recomputes the publication; redirect when not found
-   [x] "Supprimer" with confirm "Cette sous-ressource… va être supprimée…" → in the settings panel, same confirm; now removes every field of the subresource (API, `removeBySubresource`)
