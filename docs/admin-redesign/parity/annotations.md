# Parity: annotations

Step 7. Paths are relative to `packages/admin-app/src`.

E2E: `annotation_1.cy.ts`, `annotation_2.cy.ts`.

## Entry points

-   [ ] Routes `/annotations` (exact) and `/annotations/:annotationId`, admin only, with initial data — adminIndex.tsx
-   [ ] "⋮" > Annotations > "Importer des annotations": hidden file input, closes the menu — Appbar/menu/AnnotationNestedMenu.tsx
-   [ ] "⋮" > Annotations > "Exporter les annotations": disabled with no annotations, downloads `annotations` — annotations/hooks/useExportAnnotations.ts
-   [ ] Import toasts: success "Le fichier %{filename} a été importé avec succès."; partial failure (downloads `annotations_import_error` JSON); error "Une erreur est survenue lors de l'import des annotations…" — annotations/hooks/useImportAnnotations.ts
-   [ ] Export on 401 goes to `/login`

## List

-   [ ] Server-side paging 10 / 25 / 50 (default 25), sorting (default `createdAt` desc), one filter; filter change goes back to page 0 — annotations/AnnotationList.tsx
-   [ ] Loading while loading or refetching; error alert "Impossible de récupérer les annotations"
-   [ ] Row click opens the detail; checkbox selection
-   [ ] Toolbar "Colonnes" ("Choisir les colonnes"), "Filtres", "Densité" ("Choisir la densité de données")
-   [ ] "URI": contains / equals; external link "Ouvrir la ressource" (home, graph or resource); missing resource greyed without link — annotations/ResourceUriCell.tsx
-   [ ] "Titre": contains, not sortable; "La ressource a été supprimée" in italics; empty for home and graph — annotations/ResourceTitleCell.tsx
-   [ ] "Type": select "Ajout" / "Suppression" / "Commentaire" / "Correction" — annotations/filters/KindFilter.tsx
-   [ ] "Etiquette du champ" (fallback "Le champ a été supprimé"); "Id du champ" `[name]` (hidden by default); "Icône(s) du champ" with scope filter Accueil / Ressource / Sous-ressource / Facette / Graphique; "Nom interne du champ" (hidden) — annotations/filters/FieldScopeFilter.tsx
-   [ ] "Valeur d'origine"; "Valeurs proposées" (`[ a, b ]` for a multiple list) — annotations/AnnotationProposedValue.tsx
-   [ ] "Contributeur"; "Commentaire du contributeur" (hidden)
-   [ ] "Statut" chip À Traiter / En cours / Validée / Refusée / Parking, with filter — annotations/filters/StatusFilter.tsx
-   [ ] "Gestionnaire"; "Commentaire Interne" (hidden)
-   [ ] "Date de soumission", "Dernière modification" (hidden): date filter is / after / before
-   [ ] Truncated cells with a tooltip — annotations/CellWithTooltip.tsx
-   [ ] "Supprimer l(es) annotation(s) sélectionnée(s)" when rows are selected; pluralized confirm; can't close while loading; closes when the selection changes — annotations/DeleteManyButton.tsx
-   [ ] "Supprimer l(es) annotation(s) filtrée(s)" when a filter value is set and rows > 0; confirm; filter cleared after — annotations/DeleteFilteredButton.tsx
-   [ ] Toasts "%{smart_count} annotation(s) a été supprimée / ont été supprimées." and error; 401 goes to `/login`

## Detail

-   [ ] "Chargement...", error alert, redirect to the list when not found — annotations/AnnotationDetail.tsx
-   [ ] Header "Ajout : / Suppression : / Commentaire : / Correction :" + URI, or "Page d'accueil" / "Page graphique"; subtitle resource title, field label or "La ressource a été supprimée" — annotations/details/AnnotationHeader.tsx
-   [ ] "Champ" (or "Le champ a été supprimé"), "Valeur d'origine" (removal and correction only, `""` when empty) — annotations/details/AnnotationItems.tsx
-   [ ] "Valeur(s) proposée(s)": admin list values first; contributor values with icon and tooltip "Nouvelle valeur proposée par le contributeur : %{value}" — annotations/details/AnnotationProposedValue.tsx
-   [ ] "Commentaire du contributeur", "Contributeur" (name and mailto email), "Informations complémentaires" (dates)
-   [ ] "Voir la ressource" / "Voir le graphique" / "Voir l'accueil" in a new tab; disabled with tooltip "La ressource a été supprimée" — annotations/details/AnnotationForm.tsx
-   [ ] "Modifier les données" (resources only): opens `admin#/data/existing/dataset?uri=…` in a new tab
-   [ ] "Modifier l'annotation": status select with chips and help "Modifier l'état ne modifie pas les données"; "Commentaire Interne" required when validated or rejected ("Ce champ est obligatoire"); "Commentaire visible par les contributeurs"; "Gestionnaire"; schema validation — annotations/details/AnnotationInputs.tsx
-   [ ] Fixed footer "Annuler" and "Sauvegarder" (shakes with tooltip when modified), disabled while submitting
-   [ ] Toasts "La suggestion a bien été mise à jour." / error, then back to the list — annotations/hooks/useUpdateAnnotation.ts
-   [ ] "Supprimer" (warning style, aria-label "Supprimer l'annotation"), confirm "Êtes-vous sûr de vouloir supprimer cette annotation du contributeur ?", toasts, then back to the list — annotations/details/AnnotationDeleteButton.tsx
