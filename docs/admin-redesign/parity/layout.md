# Parity: layout pages, search and facets, subresources

Step 6. Paths are relative to `packages/admin-app/src` (`FC/` is `packages/frontend-common/`).

E2E: `publication.cy.ts`, `home_page.cy.ts`, `search.cy.ts`, `subresource.cy.ts`, `graph_page.cy.ts`, `admin_display.cy.ts` (support: `cypress/support/fields.ts`, `subresource.ts`, `adminNavigation.ts`).

## Routes

-   [ ] `/display` redirects to `/display/dataset` — Display.tsx
-   [ ] "Page d'accueil" `/display/dataset`, "Ressource principale" `/display/document/main`, "Sous-ressources" `/display/document/subresource` (+ `/add`, `/:id`), "Graphiques" `/display/graphic`, "Recherche et facettes" `/display/search` — DisplayRoute.tsx, Display.tsx
-   [ ] Unknown routes under `document` redirect to `/main` — DisplayRoute.tsx

## Field page

-   [ ] Tabs "Page" and "Données publiées" — fields/FieldsEdit.tsx
-   [ ] Home only: selects "DATASET - Titre" and "DATASET - Description" ("Aucun" option, saves the overview, reloads) — fields/DatasetOverviewSelect.tsx
-   [ ] Subresource only: select "SOUS-RESSOURCE - Titre" — fields/SubresourceOverviewSelect.tsx
-   [ ] "Nouveau champ" (home and graphs), disabled while loading, goes to `edit/new` — fields/AddFieldButton.tsx
-   [ ] Resource pages: split button "Nouveau champ" with "Champ vierge" and "Depuis une colonne" (`data-testid=add-field-dropdown`), disabled while loading, closes on click-away — fields/FieldAddDropdownButton.tsx
-   [ ] "Depuis une colonne" dialog "Une valeur en provenance d'une colonne existante" with the column excerpt in add mode and "Annuler" — fields/AddFromColumnDialog.tsx
-   [ ] "Supprimer le(s) champ(s) sélectionné(s)" when fields are selected, spinner while deleting; pluralized confirm listing the fields, "Annuler" / "Supprimer" (autofocus); reloads — fields/DeleteFieldsButton.tsx
-   [ ] "%{smart_count} champ(s) ajouté(s)" counter and preview spinner — Statistics.tsx
-   [ ] Empty state "Configurez votre affichage en cliquant sur…", one variant for the main resource and one for the other pages — fields/NoField.tsx

## Field grid

-   [ ] 10 columns; drag to reorder (saves positions) — fields/FieldGrid.tsx
-   [ ] Resize in 10% steps, saved silently
-   [ ] Click opens the field form; clicks blocked 200 ms after a drag or resize and while loading
-   [ ] Clicking the field name copies the identifier, toast "L'identifiant de champ a été copié dans le presse papier"
-   [ ] Selection checkbox "Sélectionner le champ"; selected cell bordered — FC/fields/FieldRepresentation.tsx
-   [ ] Annotation-disabled icon "Les annotations sont désactivées sur ce champ"
-   [ ] "légende %{field}" line with tooltip when the field captions another
-   [ ] Internal-scope icons and internal name
-   [ ] Hover icons: drag handle, "Dupliquer le champ", "Configurer le champ" (disabled while loading); toasts "Champ dupliqué" / "Erreur lors de la duplication du champ"
-   [ ] Hidden field: dashed border, 0.7 opacity
-   [ ] A new field is scrolled into view

## "Données publiées" tab

-   [ ] Read-only table of published lines; headers with label, `(name)`, hidden icon, "légende…", "Composé de %{fields}", internal icons and name; long text truncated — preview/publication/PublicationPreview.tsx, preview/Excerpt.tsx
-   [ ] Refreshed after a field save or delete — preview/publication/sagas.ts, preview/field/sagas.ts

## Search and facets

-   [ ] "Champs de recherche": multi-select "Rechercher dans les champs", "Effacer"; saved at once; toast "Erreur lors de la mise à jour des champs de recherche" — Search/SearchForm.tsx
-   [ ] "Facettes": checkbox list of resource fields, saves `isFacet`; on error toast "Erreur lors de la mise à jour des facettes" and rollback
-   [ ] "Syndication de recherche": "Titre de la ressource", "Sous-titre", "Description de la ressource", "Premier détail…", "Second détail…" — Search/usePatchFieldOverview.ts
-   [ ] "Champ de tri de la ressource" (limited to the syndication fields), "Ordre de tri" "Ascendant" / "Descendant" — Search/usePatchSortField.ts, usePatchSortOrder.ts
-   [ ] Loading after 100 ms; sort order disabled while pending; toast "Erreur lors de la mise à jour de la syndication"

## Subresources

-   [ ] Grid "Nom", "Chemin", "Identifiant" (`-` when empty); row click opens the edit page; toolbar "Colonnes", "Filtres", "Densité", "Ajouter" ("Ajouter plus de sous-ressources") — subresource/SubresourceList.tsx
-   [ ] Form "Nom" (required, autofocus), "Chemin" (column autocomplete; duplicate rejected "Une sous-ressource avec ce chemin existe déjà"), "Identifiant" (keys of the first excerpt value, disabled until a path is set, reset when it changes) — subresource/SubresourceForm.tsx
-   [ ] "Annuler"; "Sauvegarder" disabled while invalid
-   [ ] Create redirects to the new subresource — subresource/AddSubresource.tsx
-   [ ] Edit page: form and the full field page of the subresource; redirect when not found; update triggers a publication recompute — subresource/EditSubresource.tsx, sagas.ts
-   [ ] "Supprimer" with confirm "Cette sous-ressource… va être supprimée…" and "Annuler" / "Supprimer" — subresource/DeleteSubresourceButton.tsx
