# Parity: field form

Step 5. Paths are relative to `packages/admin-app/src` (`FC/` is `packages/frontend-common/`).

E2E: `formats.cy.ts`, `admin_display.cy.ts`, `hiding_value.cy.ts`, `annotation_1.cy.ts`, `annotation_2.cy.ts`, `graph_page.cy.ts` (support: `cypress/support/fields.ts`).

## Routes and behavior

-   [ ] Edit routes `…/edit/:fieldName`, `…/main/edit/:fieldName`, `…/subresource/:id/edit/:fieldName`; `edit/new` for a new field — DisplayRoute.tsx
-   [ ] Error toasts "Le champ %{fieldName} n'existe pas", "…n'est pas dans le scope %{filter}", then redirect; missing fieldName redirects — fields/wizard/index.tsx
-   [ ] A new field is a temporary `new` field until saved — FC/fields/reducer.ts
-   [ ] On save, annotation values are normalized and empty CONCAT args removed — FC/fields/sagas/saveField.ts
-   [ ] Sections "Général", "Affichage", "Annotations", "Sémantique" (Sémantique hidden for subresource fields) — fields/wizard/index.tsx
-   [ ] Value preview "Aperçu de la valeur*": label and values (dataset scope: first line only, `undefined` as text), note "* aperçu de la valeur…"; refreshed on every change (`lodexFieldFormChange`) — fields/wizard/ValuePreview.tsx
-   [ ] Action bar: "Annuler" (back to the list, hides the add-columns panel); "Sauvegarder" shakes with tooltip "Le formulaire a été modifié, pensez à le sauvegarder" when modified — fields/wizard/Actions.tsx, FC/components/SaveButton.tsx
-   [ ] "Supprimer" (hidden for `uri`), confirm "Supprimer le champ" with "Annuler" / "Accepter" — preview/RemoveButton.tsx

## Général

-   [ ] "Étiquette" — fields/FieldLabelInput.tsx
-   [ ] "Icône(s) du champ": multi toggle Accueil, Ressource, Sous-ressource, Facette, Graphique; new field gets a default from the route — fields/FieldInternal.tsx, FieldToggleInternalScope.tsx
-   [ ] "Nom interne" — fields/FieldInternalName.tsx
-   [ ] "Source de la valeur": "Valeur arbitraire", "Choix de la routine", "Donnée précalculée", "Colonne(s) existante(s)", "Depuis une sous-ressource"; columns and subresource disabled for dataset and graphic scopes; subresource hidden in subresource fields and disabled with no subresource — fields/sourceValue/SourceValueToggle.tsx
-   [ ] Arbitrary: multiline "Valeur arbitraire" — fields/sourceValue/SourceValueArbitrary.tsx
-   [ ] Routine: autocomplete "Choisir une routine" grouped by first letter, doc link, "Recommandé avec"; catalog dialog scrolled to the current routine, "Annuler" — fields/wizard/RoutineCatalogAutocomplete.tsx, RoutineCatalog.tsx
-   [ ] Routine fields "Champs de la routine": "Champ N°x" inputs, "Supprimer ce champ", "Ajouter un nouveau champ" — fields/sourceValue/SourceValueRoutine.tsx
-   [ ] Precomputed: "Précalcul existant", routine (autocomplete and catalog), "Colonne du label", "Colonne de la valeur" (disabled until a precomputation is picked); warning "Les données précalculées sont vides ou non terminées…" — fields/sourceValue/SourceValuePrecomputed.tsx
-   [ ] Columns: multi-select autocomplete "Colonne(s) existante(s)"; single column in a subresource field — fields/sourceValue/SourceValueFromColumns.tsx, SourceValueFromColumnsForSubResource.tsx
-   [ ] Subresource: "Sous-ressource" select and column autocomplete — fields/sourceValue/SourceValueFromSubResource.tsx
-   [ ] Transformers "Opérations de transformation": source-generated ones hidden; drag-sortable (pointer and keyboard); arg chips ("Vide" / "Espace"); edit and delete — fields/transformers/TransformerList.tsx, TransformerListItem.tsx
-   [ ] Transformers locked, with a message, for a subresource source without a column
-   [ ] "Tout supprimer" (disabled when nothing to remove), confirm "Supprimer toutes les opérations de transformation" — fields/transformers/TransformerRemoveAllDialog.tsx
-   [ ] Add / edit dialog "Ajouter une opération" / "Modifier une opération": autocomplete "Choisir une opération" with description and doc link, dynamic args (multiline for text), "Annuler" / "confirmer" — fields/transformers/TransformerUpsertDialog.tsx, TransformerArg.tsx

## Affichage

-   [ ] "Visible" switch — fields/FieldDisplay.tsx
-   [ ] "Afficher avec un format": current format name or "Aucun format appliqué", edit, delete, catalog button (`open-format-catalog`) — FC/formats/FormatEdition.tsx
-   [ ] Format catalog: category filters ("Tous" … "Autre" last), descriptions, doc links, current format highlighted and scrolled into view, "Annuler"; picking opens the settings — FC/formats/FormatCatalog.tsx
-   [ ] Format settings "Paramètres du format": "Appliquer un format" select (with "Aucun" and its own catalog), the format's admin component, "Annuler", "confirmer" disabled when args are invalid (new design: settings inline, no dialog) — FC/formats/FormatEditionDialog.tsx, SelectFormat.tsx
-   [ ] Format preview "Aperçu du Format" on sample data for the 8 Vega chart formats only — FC/formats/utils/components/field-set/FormatFieldSetPreview.tsx
-   [ ] Every format admin component keeps all its options (list below)
-   [ ] "largeur": 10 to 100, step 10 — fields/FieldWidthInput.tsx
-   [ ] "Légender un autre champ": "Champ à légender" with "Aucun" — fields/FieldCaption.tsx
-   [ ] "Afficher en tant que champ composé": "Champs composant l'affichage", chips reorderable by drag (pointer, keyboard, touch) and removable; missing fields show "Champ manquant" — fields/FieldComposedOf.tsx

Formats with an admin settings component (`FC/formats/**`):

-   chart: AsterPlotChart, Bubble, ClusteredChart, FieldClone, HierarchicalTree, Leaflet, Network, Network3D, ParallelCoordinatesChart, Streamgraph, Venn
-   lodex: LodexField
-   other: IstexCitation, IstexSummary, JsonDebug, ResourcesAccordion, ResourcesGrid, PaginatedTable, UnPaginatedTable
-   text: Code, CSS, EJS, EmphasedNumber, IdentifierBadge, Latex, List, MarkdownModal, Paragraph, Sentence, Sparql, Title
-   url: DefaultUrl, IFrame, Image, LinkImage, PDF
-   vega-lite: VegaLite, BarChart, BubblePlot, Cartography, HeatMap, PieChart
-   vega: FlowMap, RadarChart, TreeMap
-   shared: ColorPickerParamsAdmin, RoutineParamsAdmin, DefaultAdmin

## Annotations

-   [ ] "Ce champ peut être annoté" (default on); other controls hidden when off — fields/FieldAnnotableInput.tsx
-   [ ] "Type d'annotation": "Corriger du contenu", "Ajouter du contenu", "Supprimer du contenu" (default on) — fields/FieldAnnotationKind\*.tsx
-   [ ] "Format de l'annotation": "Texte libre" / "Liste de valeurs prédéfinies" — fields/FieldAnnotationFormat.tsx
-   [ ] List only: "Valeurs prédéfinies" (3–10 rows, "Entrer une valeur par ligne"), "Permettre aux contributeurs de proposer une nouvelle valeur", "Sélecteur _" "Choix unique" / "Choix multiple" — fields/FieldAnnotationFormatList_.tsx

## Sémantique

-   [ ] "schéma" autocomplete from the LOV API (lov.linkeddata.es): prefixed name and URI, free values allowed — fields/FieldSchemeInput.tsx
-   [ ] "Langue" with "Aucun" and the language list — fields/FieldLanguageInput.tsx
