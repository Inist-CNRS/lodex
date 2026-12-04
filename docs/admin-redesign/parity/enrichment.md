# Parity: enrichments

Step 3. Paths are relative to `packages/admin-app/src`.

E2E: `enrichment.cy.ts` (support: `cypress/support/enrichmentFormPage.ts`).

## Routes

-   [x] List, `/data/enrichment/add`, `/data/enrichment/:enrichmentId` — EnrichmentRoute.tsx — **Redesign:** unchanged, inside the new shell

## List

-   [x] Grid columns "Nom", "Colonne de la source", "Sous-chemin" (`-` when empty), "Mode avancé" (check or cross), "Statut", "Lancer", "Erreurs" ("%{errorCount} erreurs" and "Réessayer", disabled with 0 errors) — enrichment/EnrichmentList.tsx — **Redesign:** same columns in the shared grid; "Erreurs" shows "—" with no error instead of a disabled "Réessayer", and the count in red with "Réessayer" otherwise; the advanced mode check is green
-   [x] Clicking a row opens the form — **Redesign:** unchanged
-   [x] Toolbar "Colonnes", "Filtres", "Densité", "Ajouter" ("Ajouter plus d'enrichissements") — **Redesign:** shared toolbar of the admin grids; with no enrichment, an empty state with an illustration and "Créer un enrichissement" replaces the grid (new)
-   [x] "Lancer Tout" (disabled while running or loading), confirm "Lancer tous les enrichissements" with its text, buttons "Lancer Tout" / "Annuler" — **Redesign:** same rules and confirmation, in the toolbar
-   [x] Run-all errors "Échec du lancement de tous les enrichissements" / "…toutes les colonnes sources n'ont pas été trouvées." — **Redesign:** unchanged toasts
-   [x] "Lancer" disabled while IN_PROGRESS or PENDING, or right after a click; info toast "Cet enrichissement est en liste d'attente car un enrichissement est déjà en cours" — enrichment/RunButton.tsx — **Redesign:** same rules and toast; filled button, outlined once the enrichment is finished
-   [x] Status chip with the `enrichment_status_*` labels (Non démarré, En attente, En cours, En pause, Terminé, Annulé, Échoué) — enrichment/EnrichmentStatus.tsx — **Redesign:** shared status chip (step 0), same labels
-   [x] Launch and retry refused during a site generation (API 409 "Une génération du site est en cours : arrêtez-la avant de lancer une tâche à la main") — **Redesign:** unchanged, the API answers

## Form

-   [x] Progress bar while the enrichment loads — enrichment/EnrichmentForm.tsx — **Redesign:** unchanged
-   [x] "Nom" required — **Redesign:** unchanged, in the "Général" section
-   [x] Edit mode: run, error count with "Réessayer", "Statut :", "Voir les logs" — **Redesign:** in the page header: status, error count with "Réessayer" (only when there are errors), "Voir les logs", "Lancer", "Supprimer"
-   [x] "Jeu de données cible" required, defaults to the dataset, lists precomputations too; "(Vide)" or status suffix; empty sources disabled; disabled while loading — enrichment/useListDataSource.tsx — **Redesign:** same field and rules, in the "Général" section
-   [x] "Mode avancé" switch: on shows "Règles de développement" (code editor); off shows "URL du web service" (required) with the catalog, "Colonne de la source" (disabled with no source; changing it resets the sub-path) and "Sous-chemin" (disabled with no column) — **Redesign:** the switch is now a "Mode" choice "Catalogue / Mode avancé" at the end of the "Général" section, above the sections it changes, so that it stays in place; same fields and rules; "Colonne de la source" and "Sous-chemin" use the searchable column field (step 0), in a "Données envoyées" section
-   [x] Catalog dialog (prefix `ws`): type filters, selected scrolled into view, links "Documentation", "Lien ISTEX TDM", "Lien du swagger", "Annuler" — enrichment/EnrichmentCatalog.tsx, packages/frontend-common/components/Catalog.tsx — **Redesign:** shared catalog (step 0): search (new), type filters, selected item scrolled into view and marked, links "Documentation", "Lien ISTEX TDM", "Lien du swagger"; the close button replaces "Annuler". The chosen service is shown above the URL field, with "Parcourir le catalogue" or "Changer"
-   [x] Value preview, debounced 300 ms, in rule mode or column / sub-path mode: "Aperçu de la valeur*", "Chargement...", "Aucune donnée", "* valeur de la colonne source ou de la règle avancée" — enrichment/EnrichmentPreview.tsx, usePreviewDataSource.tsx — **Redesign:** same debounce and labels, in the bar at the bottom of the form: the first values next to its title, the numbered list when opened
-   [x] "Supprimer" disabled while IN_PROGRESS, PENDING or loading; confirm "Êtes-vous sûr de vouloir supprimer cet enrichissement ?" with "Annuler" / "Accepter"; toast "Enrichissement supprimé avec succès", then redirect — enrichment/DeleteEnrichmentButton.tsx — **Redesign:** same rules, confirmation and toast; red bin in the header (`ui/DeleteButton.tsx`, shared with the precomputations)
-   [x] "Retour"; "Sauvegarder" disabled while loading, IN_PROGRESS, PENDING or invalid; toasts "Enrichissement ajouté / modifié avec succès" or the raw error — **Redesign:** bar at the bottom: "Retour" while nothing changed; "Annuler" (resets the form, new) and "Sauvegarder" once a value changed; same toasts. "Sauvegarder" is no longer disabled while the form is invalid: the click shows each missing field, untouched ones included
-   [x] Logs refetched when the status changes; dialog "Logs de l'enrichissement" with "fermer" / "Télécharger logs" — enrichment/EnrichmentLogsDialog.tsx — **Redesign:** unchanged dialog, opened by "Voir les logs"
-   [x] Statuses and the dataset grid reload are pushed by the job socket — Appbar/JobProgress.tsx — **Redesign:** unchanged
