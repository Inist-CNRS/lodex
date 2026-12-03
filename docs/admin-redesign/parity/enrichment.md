# Parity: enrichments

Step 3. Paths are relative to `packages/admin-app/src`.

E2E: `enrichment.cy.ts` (support: `cypress/support/enrichmentFormPage.ts`).

## Routes

-   [ ] List, `/data/enrichment/add`, `/data/enrichment/:enrichmentId` — EnrichmentRoute.tsx

## List

-   [ ] Grid columns "Nom", "Colonne de la source", "Sous-chemin" (`-` when empty), "Mode avancé" (check or cross), "Statut", "Lancer", "Erreurs" ("%{errorCount} erreurs" and "Réessayer", disabled with 0 errors) — enrichment/EnrichmentList.tsx
-   [ ] Clicking a row opens the form
-   [ ] Toolbar "Colonnes", "Filtres", "Densité", "Ajouter" ("Ajouter plus d'enrichissements")
-   [ ] "Lancer Tout" (disabled while running or loading), confirm "Lancer tous les enrichissements" with its text, buttons "Lancer Tout" / "Annuler"
-   [ ] Run-all errors "Échec du lancement de tous les enrichissements" / "…toutes les colonnes sources n'ont pas été trouvées."
-   [ ] "Lancer" disabled while IN_PROGRESS or PENDING, or right after a click; info toast "Cet enrichissement est en liste d'attente car un enrichissement est déjà en cours" — enrichment/RunButton.tsx
-   [ ] Status chip with the `enrichment_status_*` labels (Non démarré, En attente, En cours, En pause, Terminé, Annulé, Échoué) — enrichment/EnrichmentStatus.tsx
-   [ ] Launch and retry refused during a site generation (API 409 "Une génération du site est en cours : arrêtez-la avant de lancer une tâche à la main")

## Form

-   [ ] Progress bar while the enrichment loads — enrichment/EnrichmentForm.tsx
-   [ ] "Nom" required
-   [ ] Edit mode: run, error count with "Réessayer", "Statut :", "Voir les logs"
-   [ ] "Jeu de données cible" required, defaults to the dataset, lists precomputations too; "(Vide)" or status suffix; empty sources disabled; disabled while loading — enrichment/useListDataSource.tsx
-   [ ] "Mode avancé" switch: on shows "Règles de développement" (code editor); off shows "URL du web service" (required) with the catalog, "Colonne de la source" (disabled with no source; changing it resets the sub-path) and "Sous-chemin" (disabled with no column)
-   [ ] Catalog dialog (prefix `ws`): type filters, selected scrolled into view, links "Documentation", "Lien ISTEX TDM", "Lien du swagger", "Annuler" — enrichment/EnrichmentCatalog.tsx, packages/frontend-common/components/Catalog.tsx
-   [ ] Value preview, debounced 300 ms, in rule mode or column / sub-path mode: "Aperçu de la valeur*", "Chargement...", "Aucune donnée", "* valeur de la colonne source ou de la règle avancée" — enrichment/EnrichmentPreview.tsx, usePreviewDataSource.tsx
-   [ ] "Supprimer" disabled while IN_PROGRESS, PENDING or loading; confirm "Êtes-vous sûr de vouloir supprimer cet enrichissement ?" with "Annuler" / "Accepter"; toast "Enrichissement supprimé avec succès", then redirect — enrichment/DeleteEnrichmentButton.tsx
-   [ ] "Retour"; "Sauvegarder" disabled while loading, IN_PROGRESS, PENDING or invalid; toasts "Enrichissement ajouté / modifié avec succès" or the raw error
-   [ ] Logs refetched when the status changes; dialog "Logs de l'enrichissement" with "fermer" / "Télécharger logs" — enrichment/EnrichmentLogsDialog.tsx
-   [ ] Statuses and the dataset grid reload are pushed by the job socket — Appbar/JobProgress.tsx
