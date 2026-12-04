# Parity: data, upload, hidden resources

Step 2. Paths are relative to `packages/admin-app/src`.

E2E: `publication.cy.ts` (adding more data, loader list and filters), `hiding_value.cy.ts`, `siteWizard.cy.ts`. Not covered: dataset grid actions (delete selected or filtered rows, quick edit, footer toggles), custom loader, hidden resources page.

## Routing

-   [x] `/data` redirects to `/data/existing`; other routes `add`, `removed`, `enrichment`, `precomputed` — Data.tsx — **Redesign:** unchanged, inside the new shell
-   [x] `/data/existing` redirects to `/dataset`, keeping the query string — data/DataRoute.tsx — **Redesign:** unchanged, inside the new shell

## Data page

-   [x] Import in progress with no data yet: "Import en cours", description, progress bar, `role=status` — data/ImportInProgress.tsx — **Redesign:** unchanged, inside the new shell
-   [x] No data: upload page — data/DataRoute.tsx — **Redesign:** unchanged; the upload page itself keeps its look (see Upload)
-   [x] Tabs "Jeu de données" and "Données précalculées"; the second is disabled while loading, on error, or with no FINISHED precomputation (new design: expandable "Données précalculées" sidebar entry) — data/DataRoute.tsx — **Redesign:** no tabs. The page title is "Jeu de données" or the precomputation name, with "%{n} lignes · %{n} colonnes" (hidden on phones). Under "Jeu de données" in the sidebar, an expandable "Données précalculées" entry with the count of finished precomputations; nothing to open while loading ("Chargement..."), with none finished ("Aucun précalcul terminé", new key `no_finished_precomputation`) or on error ("Impossible de charger les précalculs" in red, new key `precomputations_load_error`)
-   [x] Precomputation select "Sélectionner les données précalculées": items "name (status)", unfinished ones disabled, "Chargement..." — data/PreComputationSelector.tsx — **Redesign:** the select is gone: the sidebar entry lists the finished precomputations only (the others have no results); the picker below still shows every one with its status. The results page says "Résultat du précalcul « %{name} »." (new key `precomputed_result_of`) with "Retour au jeu de données"
-   [x] Selection kept in `?precomputation=`; a single FINISHED precomputation is selected automatically — data/DataRoute.tsx — **Redesign:** unchanged; the sidebar links set `?precomputation=`
-   [x] Picker when nothing is selected: title, description "Choisissez un précalcul : ses résultats s'affichent ici.", cards with status chip, unfinished ones disabled — data/PrecomputationPicker.tsx — **Redesign:** unchanged, shown on `/data/existing/precomputation` without a choice
-   [x] Picker empty state "Aucun précalcul à afficher" / "Créez-en un depuis la page Précalculs." with a "Précalculs" button — data/PrecomputationPicker.tsx — **Redesign:** unchanged, inside the new shell
-   [x] `/data/add` shows the upload page; after a clear it offers the wizard and redirects to `/data/existing` — data/DataAddRoute.tsx — **Redesign:** unchanged, inside the new shell

## Dataset grid (also used for precomputed results)

-   [x] Server-side paging, sorting, filtering; previous page kept while loading; no refetch on focus — parsing/ParsingResult.tsx — **Redesign:** unchanged, in a bordered white card
-   [x] Filter operators: number `= < >`, boolean, string "contient" / "égal à"; object columns cannot be filtered or sorted; only the first filter is used — **Redesign:** unchanged, inside the new shell
-   [x] `?uri=` pre-fills a "uri contains" filter — **Redesign:** unchanged, inside the new shell
-   [x] Hidden columns `_id`, `_lodex*`; `uri` always shown — **Redesign:** unchanged, inside the new shell
-   [x] Enriched columns highlighted; header "%{name} (%{errorCount} erreurs)" in warning color — **Redesign:** light green cells, green header with a ✦ icon; with errors the header stays in warning color
-   [x] Cells: spinner while the enrichment runs, chips `undefined`, `null`, red `Error` (values starting with `[Error]`, `ERROR`, `TypeError`), JSON otherwise with a tooltip — **Redesign:** same, with small chips
-   [x] Reloads when `totalLoadedLines` changes during an import and when an enrichment status changes, keeping filter and page — **Redesign:** unchanged, inside the new shell
-   [x] Checkbox selection; clicking a row does not select it — **Redesign:** unchanged, inside the new shell
-   [x] Toolbar "Colonnes" ("Choisir les colonnes", "Tout afficher" / "Tout cacher"), "Filtres", "Densité" ("Choisir la densité de données": Compact / Standard / Confortable), "Ajouter" ("Ajouter plus de données", to `/data/add`) — **Redesign:** the shared `DataGridToolbar` (step 0), same buttons
-   [x] "Supprimer le(s) ligne(s) sélectionnée(s)" when rows are selected; pluralized confirm, "Annuler" / "Supprimer", loading, cannot close while loading — parsing/DeleteManyButton.tsx — **Redesign:** red text button on the right of the toolbar, same confirm
-   [x] "Supprimer le(s) ligne(s) filtrée(s)" when a filter has a value and rows match; confirm "Êtes-vous sûr de vouloir supprimer toutes les lignes correspondant au filtre courant?"; filter cleared after — parsing/DeleteFilteredButton.tsx — **Redesign:** red text button on the right of the toolbar, same confirm
-   [x] Toasts "Ligne(s) supprimée(s) avec succès" / "Une erreur est survenue durant la suppression, veuillez réessayer plus tard" — **Redesign:** unchanged, inside the new shell
-   [x] Footer toggles "%{smart_count} colonnes chargées" and "%{smart_count} colonnes enrichies" (show / hide), "Rafraîchir" (spins while fetching), "Lignes par page" 25 / 50 / 100 — **Redesign:** pill toggles (`aria-pressed`, faded when hidden), the enriched one only when there are enriched columns; "Rafraîchir" icon button; on phones the "Lignes par page" label is hidden, its select stays

## Quick edit drawer

-   [x] Clicking a cell (not the checkbox) opens a right drawer, 45% wide — parsing/ParsingEditCell.tsx — **Redesign:** the shared `SideDrawer` (step 0): 45% wide, full width on phones
-   [x] Title "Colonne <field> pour la ligne <uri|ark>" — **Redesign:** column in green, row in orange
-   [x] Simple value: multiline input on a dark editor; object or array: JSON tree editor (edit, add, delete keys) — **Redesign:** same; the dark editor fills the drawer
-   [x] Error value: read-only, title "Enrichissement %{column_name} pour la ligne %{row_name}" — **Redesign:** red title, the error in the dark editor
-   [x] "Annuler", "Sauvegarder" with menu "En tant que number / string / boolean / array / object"; plain save keeps the previous type — **Redesign:** at the bottom right; the type menu opens above the button
-   [x] Toasts "La valeur n'est pas un nombre / un tableau / un objet", "Champ mis à jour avec la nouvelle valeur"; drawer closes after save — **Redesign:** unchanged, inside the new shell
-   [x] Works on precomputed results too (`precomputedId`) — **Redesign:** unchanged, inside the new shell

## Upload

Kept as it is: the current upload page fits the new design (decided by the developer on 2026-12-04). It shows inside the new shell, unchanged.

-   [x] Progress bar while the site model loads, then simplified upload if the site has a model, else full upload — upload/UploadPage.tsx
-   [x] Wizard card "ou" / "Générer le site à partir d'un modèle" — upload/importPage.tsx
-   [x] "Importer des données" heading and subtitle — upload/Upload.tsx
-   [x] Source tabs "Fichier", "Lien web", "Saisie libre" — upload/DatasetSourceInput.tsx
-   [x] Multi-file dropzone "Glissez des fichiers ici ou parcourez", hint "CSV, TSV, JSON, XML… (%{limit} Go maximum au total)", file chips removable, "Inspection du fichier" while dropping
-   [x] Toasts "Fichier(s) %{name} ajouté(s) avec succès"; error "%{limit} Go maximum" over the limit
-   [x] Dropzone disabled when a URL is set; URL field disabled when files are selected
-   [x] URL field "Depuis une URL", "Importer un fichier accessible en ligne", validation "URL invalide" / "URL valide : le serveur Lodex téléchargera le fichier"
-   [x] Free text in a code editor
-   [x] Error alert "Error uploading given file:" plus the translated error
-   [x] Loader select "Choisir un loader": "AUTO - avec l'extension du nom de fichier" (when detectable), loaders sorted by name, "Loader personnalisé" when active — upload/LoaderSelect.tsx
-   [x] Loader errors "Fichiers de formats différents : choisissez un loader" / "Format non reconnu : choisissez un loader"
-   [x] Formats list dialog: filters Tout, CSV, TSV, XML, JSON, Autre; comments; selected scrolled into view; "Annuler" — upload/ListDialog.tsx
-   [x] "Personnaliser le loader" (disabled with no loader or AUTO): dialog "Personnalisation du loader", script loading spinner, editor "Règles de développement", "supprimer" (back to automatic), "Annuler", "Sauvegarder" — upload/CustomLoader.tsx
-   [x] "Importer les données" disabled while uploading, with no source or no loader
-   [x] Data already exists: confirm "Attention" with "Annuler" / "Accepter", then redirect to `/data/existing`
-   [x] Simplified upload: "Vous utilisez le modèle **%{name}**…", "accéder à la documentation", import help, tabs limited to the model's import types, generation error — upload/SimplifiedUpload.tsx
-   [x] Simplified confirm: switch "Automatiquement relancer tous les enrichissements et précalculs (conseillé)" (only when there are some), switch "Publier le site après l'import" (defaults to the current state), confirm disabled while loading — upload/SimplifiedUploadConfirm.tsx
-   [x] Upload progress dialog with stop — upload/SimplifiedUpload.tsx, siteGeneration/UploadProgressDialog.tsx
-   [x] Upload of file, URL and text; `import_error` → "Erreur lors de l'import"; auto-publish — upload/sagas/

## Hidden resources (`/data/removed`)

Redesigned after step 2: page header with the actions, a grid like the annotations list, and an empty state.

-   [x] "Ressources cachées" with "Importer" (JSON only, spinner, disabled while uploading) and "Exporter" (`hiddenResources.json`) — removedResources/
-   [x] Toasts "Import réalisé avec succès" / "Erreur lors de l'import"; page reloads after import
-   [x] Table "Date enlevée :", "Votre explication", "Restaurer" per row, then the model columns; "Chargement..."; 10 per page ("Page", "par page", "Affichage {from} à {to} sur {total}"); no empty state today

Rulings:

-   The table becomes a data grid with server paging 10 / 25 / 50 and its toolbar ("Colonnes", "Filtres", "Densité"); its own pager replaces "Page", "par page", "Affichage…". "Chargement..." becomes the grid's loading bar.
-   "Date enlevée :" becomes the column "Cachée le" (`hidden_at`), without the colon.
-   With no hidden resource, an empty state says where hidden resources come from.
