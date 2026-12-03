# Parity: precomputed

Step 4. Paths are relative to `packages/admin-app/src`.

E2E: `precomputation.cy.ts` (support: `cypress/support/precomputation.ts`).

## Routes

-   [ ] List, `/data/precomputed/add`, `/data/precomputed/:precomputedId` — PrecomputedRoute.tsx

## List

-   [ ] Grid columns "Nom", "URL du web service", "Colonne(s) source(s)", "Statut", "Lancer"; clicking a row opens the form — precomputed/PrecomputedList.tsx
-   [ ] Toolbar "Colonnes", "Filtres", "Densité", "Ajouter" ("Ajouter plus de données précalculées")
-   [ ] "Lancer" enabled only when the status is empty, FINISHED, ERROR or CANCELED; on FINISHED confirm "Confirmer l'exécution du précalcul ?" / "En exécutant ce précalcul, vous effacerez les résultats existants." — precomputed/RunButton.tsx
-   [ ] Info toast "Ces données précalculées sont en liste d'attente car un précalcul est déjà en cours"
-   [ ] Status chips En attente, En cours, En pause, Terminé, Échoué, Annulé, En attente (on hold), Non démarré; elapsed time, refreshed every 59 s — precomputed/PrecomputedStatus.tsx
-   [ ] Launch refused during a site generation (API 409)

## Form

-   [ ] "Nom" and "URL du web service" required; catalog button — precomputed/PrecomputedForm.tsx
-   [ ] Catalog dialog (prefix `pc`): type filters, selected scrolled into view, links "Documentation", "Lien ISTEX TDM", "Lien du swagger", "Annuler" — precomputed/PrecomputedCatalog.ts
-   [ ] "Colonne(s) source(s)" required multi-select autocomplete ("Ce champ est obligatoire") — precomputed/SourceValueFromColumns.tsx
-   [ ] Edit mode: run; "Annuler le précalcul" when IN_PROGRESS or ON_HOLD (toasts "Précalcul annulé avec succés", `precomputed_cancel_error`); "Statut :"; "Voir les logs"
-   [ ] FINISHED: "Voir les données précalculées" (to the data screen) and "Télécharger les données" (JSON)
-   [ ] Import result: JSON file input, disabled unless runnable; on FINISHED confirm "Importer les résultats du précalcul" / "Attention : ceci écrasera les résultats actuels"; toasts "Import réalisé avec succès" / "Erreur lors de l'import" — precomputed/ImportPrecomputedResult.tsx
-   [ ] "Supprimer" (no confirmation today); toast "Données précalculées supprimées avec succès", then redirect
-   [ ] "Retour"; "Sauvegarder" disabled while submitting, loading, IN_PROGRESS or PENDING; toasts "…ajoutées avec succès" (then redirect to the item) / "…modifiées avec succès" / raw error
-   [ ] Live logs over socket `${db}_${tenant}-precomputed-job-${jobId}`, refetch on connect error; toast "Impossible de récupérer les logs"
-   [ ] Logs dialog "Logs des données précalculées": virtualized list, colors by level, "fermer", "Télécharger logs" (`.log`) — precomputed/PrecomputedLogsDialog.tsx
-   [ ] Value preview "Aperçu de la valeur*": columns joined with `|`, "Aucune donnée", "* valeur de la(des) colonne(s) source(s)" — precomputed/PrecomputedPreview.tsx
-   [ ] The job can't be cancelled from the app bar (cancel is only here)
