# Parity: data, upload, hidden resources

Step 2. Paths are relative to `packages/admin-app/src`.

E2E: `publication.cy.ts` (adding more data, loader list and filters), `hiding_value.cy.ts`, `siteWizard.cy.ts`. Not covered: dataset grid actions (delete selected or filtered rows, quick edit, footer toggles), custom loader, hidden resources page.

## Routing

-   [ ] `/data` redirects to `/data/existing`; other routes `add`, `removed`, `enrichment`, `precomputed` — Data.tsx
-   [ ] `/data/existing` redirects to `/dataset`, keeping the query string — data/DataRoute.tsx

## Data page

-   [ ] Import in progress with no data yet: "Import en cours", description, progress bar, `role=status` — data/ImportInProgress.tsx
-   [ ] No data: upload page — data/DataRoute.tsx
-   [ ] Tabs "Jeu de données" and "Données précalculées"; the second is disabled while loading, on error, or with no FINISHED precomputation (new design: expandable "Données précalculées" sidebar entry) — data/DataRoute.tsx
-   [ ] Precomputation select "Sélectionner les données précalculées": items "name (status)", unfinished ones disabled, "Chargement..." — data/PreComputationSelector.tsx
-   [ ] Selection kept in `?precomputation=`; a single FINISHED precomputation is selected automatically — data/DataRoute.tsx
-   [ ] Picker when nothing is selected: title, description "Choisissez un précalcul : ses résultats s'affichent ici.", cards with status chip, unfinished ones disabled — data/PrecomputationPicker.tsx
-   [ ] Picker empty state "Aucun précalcul à afficher" / "Créez-en un depuis la page Précalculs." with a "Précalculs" button — data/PrecomputationPicker.tsx
-   [ ] `/data/add` shows the upload page; after a clear it offers the wizard and redirects to `/data/existing` — data/DataAddRoute.tsx

## Dataset grid (also used for precomputed results)

-   [ ] Server-side paging, sorting, filtering; previous page kept while loading; no refetch on focus — parsing/ParsingResult.tsx
-   [ ] Filter operators: number `= < >`, boolean, string "contient" / "égal à"; object columns cannot be filtered or sorted; only the first filter is used
-   [ ] `?uri=` pre-fills a "uri contains" filter
-   [ ] Hidden columns `_id`, `_lodex*`; `uri` always shown
-   [ ] Enriched columns highlighted; header "%{name} (%{errorCount} erreurs)" in warning color
-   [ ] Cells: spinner while the enrichment runs, chips `undefined`, `null`, red `Error` (values starting with `[Error]`, `ERROR`, `TypeError`), JSON otherwise with a tooltip
-   [ ] Reloads when `totalLoadedLines` changes during an import and when an enrichment status changes, keeping filter and page
-   [ ] Checkbox selection; clicking a row does not select it
-   [ ] Toolbar "Colonnes" ("Choisir les colonnes", "Tout afficher" / "Tout cacher"), "Filtres", "Densité" ("Choisir la densité de données": Compact / Standard / Confortable), "Ajouter" ("Ajouter plus de données", to `/data/add`)
-   [ ] "Supprimer le(s) ligne(s) sélectionnée(s)" when rows are selected; pluralized confirm, "Annuler" / "Supprimer", loading, cannot close while loading — parsing/DeleteManyButton.tsx
-   [ ] "Supprimer le(s) ligne(s) filtrée(s)" when a filter has a value and rows match; confirm "Êtes-vous sûr de vouloir supprimer toutes les lignes correspondant au filtre courant?"; filter cleared after — parsing/DeleteFilteredButton.tsx
-   [ ] Toasts "Ligne(s) supprimée(s) avec succès" / "Une erreur est survenue durant la suppression, veuillez réessayer plus tard"
-   [ ] Footer toggles "%{smart_count} colonnes chargées" and "%{smart_count} colonnes enrichies" (show / hide), "Rafraîchir" (spins while fetching), "Lignes par page" 25 / 50 / 100

## Quick edit drawer

-   [ ] Clicking a cell (not the checkbox) opens a right drawer, 45% wide — parsing/ParsingEditCell.tsx
-   [ ] Title "Colonne <field> pour la ligne <uri|ark>"
-   [ ] Simple value: multiline input on a dark editor; object or array: JSON tree editor (edit, add, delete keys)
-   [ ] Error value: read-only, title "Enrichissement %{column_name} pour la ligne %{row_name}"
-   [ ] "Annuler", "Sauvegarder" with menu "En tant que number / string / boolean / array / object"; plain save keeps the previous type
-   [ ] Toasts "La valeur n'est pas un nombre / un tableau / un objet", "Champ mis à jour avec la nouvelle valeur"; drawer closes after save
-   [ ] Works on precomputed results too (`precomputedId`)

## Upload

-   [ ] Progress bar while the site model loads, then simplified upload if the site has a model, else full upload — upload/UploadPage.tsx
-   [ ] Wizard card "ou" / "Générer le site à partir d'un modèle" — upload/importPage.tsx
-   [ ] "Importer des données" heading and subtitle — upload/Upload.tsx
-   [ ] Source tabs "Fichier", "Lien web", "Saisie libre" — upload/DatasetSourceInput.tsx
-   [ ] Multi-file dropzone "Glissez des fichiers ici ou parcourez", hint "CSV, TSV, JSON, XML… (%{limit} Go maximum au total)", file chips removable, "Inspection du fichier" while dropping
-   [ ] Toasts "Fichier(s) %{name} ajouté(s) avec succès"; error "%{limit} Go maximum" over the limit
-   [ ] Dropzone disabled when a URL is set; URL field disabled when files are selected
-   [ ] URL field "Depuis une URL", "Importer un fichier accessible en ligne", validation "URL invalide" / "URL valide : le serveur Lodex téléchargera le fichier"
-   [ ] Free text in a code editor
-   [ ] Error alert "Error uploading given file:" plus the translated error
-   [ ] Loader select "Choisir un loader": "AUTO - avec l'extension du nom de fichier" (when detectable), loaders sorted by name, "Loader personnalisé" when active — upload/LoaderSelect.tsx
-   [ ] Loader errors "Fichiers de formats différents : choisissez un loader" / "Format non reconnu : choisissez un loader"
-   [ ] Formats list dialog: filters Tout, CSV, TSV, XML, JSON, Autre; comments; selected scrolled into view; "Annuler" — upload/ListDialog.tsx
-   [ ] "Personnaliser le loader" (disabled with no loader or AUTO): dialog "Personnalisation du loader", script loading spinner, editor "Règles de développement", "supprimer" (back to automatic), "Annuler", "Sauvegarder" — upload/CustomLoader.tsx
-   [ ] "Importer les données" disabled while uploading, with no source or no loader
-   [ ] Data already exists: confirm "Attention" with "Annuler" / "Accepter", then redirect to `/data/existing`
-   [ ] Simplified upload: "Vous utilisez le modèle **%{name}**…", "accéder à la documentation", import help, tabs limited to the model's import types, generation error — upload/SimplifiedUpload.tsx
-   [ ] Simplified confirm: switch "Automatiquement relancer tous les enrichissements et précalculs (conseillé)" (only when there are some), switch "Publier le site après l'import" (defaults to the current state), confirm disabled while loading — upload/SimplifiedUploadConfirm.tsx
-   [ ] Upload progress dialog with stop — upload/SimplifiedUpload.tsx, siteGeneration/UploadProgressDialog.tsx
-   [ ] Upload of file, URL and text; `import_error` → "Erreur lors de l'import"; auto-publish — upload/sagas/

## Hidden resources (`/data/removed`)

-   [ ] "Ressources cachées" with "Importer" (JSON only, spinner, disabled while uploading) and "Exporter" (`hiddenResources.json`) — removedResources/
-   [ ] Toasts "Import réalisé avec succès" / "Erreur lors de l'import"; page reloads after import
-   [ ] Table "Date enlevée :", "Votre explication", "Restaurer" per row, then the model columns; "Chargement..."; 10 per page ("Page", "par page", "Affichage {from} à {to} sur {total}"); no empty state today
