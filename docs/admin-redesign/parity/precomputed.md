# Parity: precomputed

Step 4. Paths are relative to `packages/admin-app/src`.

E2E: `precomputation.cy.ts` (support: `cypress/support/precomputation.ts`).

## Routes

-   [x] List, `/data/precomputed/add`, `/data/precomputed/:precomputedId` — PrecomputedRoute.tsx — **Redesign:** unchanged, inside the new shell

## List

-   [x] Grid columns "Nom", "URL du web service", "Colonne(s) source(s)", "Statut", "Lancer"; clicking a row opens the form — precomputed/PrecomputedList.tsx — **Redesign:** same columns in the shared grid; the URL in monospace, cut with an ellipsis (full URL on hover); the source columns joined with ", "
-   [x] Toolbar "Colonnes", "Filtres", "Densité", "Ajouter" ("Ajouter plus de données précalculées") — **Redesign:** shared toolbar of the admin grids; with no precomputation, an empty state with an illustration and "Créer un précalcul" replaces the grid (new)
-   [x] "Lancer" enabled only when the status is empty, FINISHED, ERROR or CANCELED; on FINISHED confirm "Confirmer l'exécution du précalcul ?" / "En exécutant ce précalcul, vous effacerez les résultats existants." — precomputed/RunButton.tsx — **Redesign:** same rules and confirmation; filled button, outlined once the precomputation is finished
-   [x] Info toast "Ces données précalculées sont en liste d'attente car un précalcul est déjà en cours" — **Redesign:** unchanged
-   [x] Status chips En attente, En cours, En pause, Terminé, Échoué, Annulé, En attente (on hold), Non démarré; elapsed time, refreshed every 59 s — precomputed/PrecomputedStatus.tsx — **Redesign:** shared status chip (step 0), same labels; the elapsed time is in the chip, only while PENDING, IN_PROGRESS or ON_HOLD
-   [x] Launch refused during a site generation (API 409) — **Redesign:** unchanged, the API answers

## Form

-   [x] "Nom" and "URL du web service" required; catalog button — precomputed/PrecomputedForm.tsx — **Redesign:** "Nom" in a "Général" section; "URL du web service" in a "Service web" section, below the chosen service ("Parcourir le catalogue" or "Changer") and above the hint "Le service rappelle Lodex sur /webhook/compute_webservice/ quand le résultat est prêt." (new)
-   [x] Catalog dialog (prefix `pc`): type filters, selected scrolled into view, links "Documentation", "Lien ISTEX TDM", "Lien du swagger", "Annuler" — **Redesign:** shared catalog (step 0, `ui/ServiceCatalog.tsx`, as the enrichments): search (new), type filters, selected item scrolled into view and marked, the same links; the close button replaces "Annuler"
-   [x] "Colonne(s) source(s)" required multi-select autocomplete ("Ce champ est obligatoire") — **Redesign:** the searchable column field (step 0), in a "Colonnes sources" section with the hint "Rassemblées dans une archive TAR, une ligne par ressource." (new)
-   [x] Edit mode: run; "Annuler le précalcul" when IN_PROGRESS or ON_HOLD (toasts "Précalcul annulé avec succés", `precomputed_cancel_error`); "Statut :"; "Voir les logs" — **Redesign:** in the page header: status, "Annuler le précalcul" (same rule and toasts), "Voir les logs", "Lancer", delete
-   [x] FINISHED: "Voir les données précalculées" (to the data screen) and "Télécharger les données" (JSON) — **Redesign:** same buttons, in a "Résultats" section of the edit mode; before that, "Pas encore de résultat : lancez le précalcul." (new)
-   [x] Import result: JSON file input, disabled unless runnable; on FINISHED confirm "Importer les résultats du précalcul" / "Attention : ceci écrasera les résultats actuels"; toasts "Import réalisé avec succès" / "Erreur lors de l'import" — precomputed/ImportPrecomputedResult.tsx — **Redesign:** same rules, confirmation and toasts, in the "Résultats" section, after "Ou importez des résultats calculés ailleurs (fichier JSON)."
-   [x] "Supprimer" (no confirmation today); toast "Données précalculées supprimées avec succès", then redirect — **Redesign:** red bin in the header (shared with the enrichments, `ui/DeleteButton.tsx`), now confirmed: "Êtes-vous sûr de vouloir supprimer ce précalcul ?" / "En supprimant ce précalcul, vous supprimerez également ses résultats.", "Annuler" / "Accepter" (new); disabled while IN_PROGRESS, PENDING or loading (new); same toast and redirect
-   [x] "Retour"; "Sauvegarder" disabled while submitting, loading, IN_PROGRESS or PENDING; toasts "…ajoutées avec succès" (then redirect to the item) / "…modifiées avec succès" / raw error — **Redesign:** bar at the bottom: "Retour" while nothing changed; "Annuler" (resets the form, new) and "Sauvegarder" (same rules and toasts) once a value changed; Enter in a field saves, and a save with missing fields shows them
-   [x] Live logs over socket `${db}_${tenant}-precomputed-job-${jobId}`, refetch on connect error; toast "Impossible de récupérer les logs" — **Redesign:** unchanged
-   [x] Logs dialog "Logs des données précalculées": virtualized list, colors by level, "fermer", "Télécharger logs" (`.log`) — precomputed/PrecomputedLogsDialog.tsx — **Redesign:** unchanged dialog, opened by "Voir les logs"
-   [x] Value preview "Aperçu de la valeur*": columns joined with `|`, "Aucune donnée", "* valeur de la(des) colonne(s) source(s)" — **Redesign:** same values and labels, in the bar at the bottom of the form (shared with the enrichments): the first values next to its title, the numbered list when opened
-   [x] The job can't be cancelled from the app bar (cancel is only here) — **Redesign:** unchanged
