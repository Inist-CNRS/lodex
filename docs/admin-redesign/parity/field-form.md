# Parity: field form

Step 5. Paths are relative to `packages/admin-app/src` (`FC/` is `packages/frontend-common/`).

E2E: `formats.cy.ts`, `admin_display.cy.ts`, `hiding_value.cy.ts`, `annotation_1.cy.ts`, `annotation_2.cy.ts`, `graph_page.cy.ts` (support: `cypress/support/fields.ts`).

## Routes and behavior

-   [x] Edit routes `…/edit/:fieldName`, `…/main/edit/:fieldName`, `…/subresource/:id/edit/:fieldName`; `edit/new` for a new field — DisplayRoute.tsx — **Redesign:** unchanged
-   [x] Error toasts "Le champ %{fieldName} n'existe pas", "…n'est pas dans le scope %{filter}", then redirect; missing fieldName redirects — fields/wizard/index.tsx — **Redesign:** unchanged
-   [x] A new field is a temporary `new` field until saved — FC/fields/reducer.ts — **Redesign:** unchanged; it can be saved without a change, and "Annuler" leaves it
-   [x] On save, annotation values are normalized and empty CONCAT args removed — FC/fields/sagas/saveField.ts — **Redesign:** unchanged
-   [x] Sections "Général", "Affichage", "Annotations", "Sémantique" (Sémantique hidden for subresource fields) — fields/wizard/index.tsx — **Redesign:** a side navigation of the four sections (a scrolling row on phones), each with a summary of what it holds (new): value source and columns; hidden, format and width; annotable or not; end of the scheme URI. "Sémantique" is no longer listed for subresource fields. Above it, a breadcrumb back to the layout page and a header with the label (editable in place, as the "Étiquette" field), `[name]` and the page
-   [x] Value preview "Aperçu de la valeur*": label and values (dataset scope: first line only, `undefined` as text), note "* aperçu de la valeur…"; refreshed on every change (`lodexFieldFormChange`) — fields/wizard/ValuePreview.tsx — **Redesign:** same values and note, in the bar at the bottom of the form (shared with the enrichments and precomputations): the first values next to its title, the numbered list when opened
-   [x] Action bar: "Annuler" (back to the list, hides the add-columns panel); "Sauvegarder" shakes with tooltip "Le formulaire a été modifié, pensez à le sauvegarder" when modified — fields/wizard/Actions.tsx, FC/components/SaveButton.tsx — **Redesign:** bar at the bottom: "Retour" (back to the list, hides the add-columns panel) while nothing changed; "Modifications non enregistrées", "Annuler" (resets the form, new) and "Sauvegarder" once a value changed, instead of the shaking button and its tooltip
-   [x] "Supprimer" (hidden for `uri`), confirm "Supprimer le champ" with "Annuler" / "Accepter" — preview/RemoveButton.tsx — **Redesign:** red bin in the header (`ui/DeleteButton.tsx`), same confirmation "Supprimer le champ" with "Annuler" / "Accepter"; also hidden for a new field
-   [x] Duplicate a field (`POST /api/field/duplicate`), toasts "Champ dupliqué" / "Erreur lors de la duplication du champ" — fields/FieldGrid.tsx — **Redesign:** unchanged in the grid; also a "Dupliquer" button in the header of the form (new), hidden for a new field

## Général

-   [x] "Étiquette" — fields/FieldLabelInput.tsx — **Redesign:** unchanged, next to "Nom interne" (under it on phones)
-   [x] "Icône(s) du champ": multi toggle Accueil, Ressource, Sous-ressource, Facette, Graphique; new field gets a default from the route — fields/FieldInternal.tsx, FieldToggleInternalScope.tsx — **Redesign:** same multiple choice and default, as chips with their icon and label (`ui/ToggleChip.tsx`) instead of icons with a tooltip; next to "Langue"
-   [x] "Nom interne" — fields/FieldInternalName.tsx — **Redesign:** unchanged
-   [x] "Source de la valeur": "Valeur arbitraire", "Choix de la routine", "Donnée précalculée", "Colonne(s) existante(s)", "Depuis une sous-ressource"; columns and subresource disabled for dataset and graphic scopes; subresource hidden in subresource fields and disabled with no subresource — fields/sourceValue/SourceValueToggle.tsx — **Redesign:** same choices and rules (a disabled choice keeps its border), as a wrapping grid of compact buttons (icon and label) instead of large tiles, in the order of the mockup: "Colonne(s) existante(s)", "Valeur arbitraire", "Depuis une sous-ressource", "Donnée précalculée", "Choix de la routine"
-   [x] Arbitrary: multiline "Valeur arbitraire" — fields/sourceValue/SourceValueArbitrary.tsx — **Redesign:** unchanged
-   [x] Routine: autocomplete "Choisir une routine" grouped by first letter, doc link, "Recommandé avec"; catalog dialog scrolled to the current routine, "Annuler" — fields/wizard/RoutineCatalogAutocomplete.tsx, RoutineCatalog.tsx — **Redesign:** a card as the format card (`ui/ChoiceCard.tsx`, `fields/RoutinePicker.tsx`): the routine name, its description, "Recommandé avec", its doc link and "Changer"; without a routine "Aucune routine" and "Choisir une routine" (`open-routine-catalog`). The autocomplete is replaced by the shared catalog (`ui/CatalogDialog.tsx`): search (new), descriptions with "Recommandé avec", URL, doc links, current routine marked and scrolled into view; the close button replaces "Annuler"
-   [x] Routine fields "Champs de la routine": "Champ N°x" inputs, "Supprimer ce champ", "Ajouter un nouveau champ" — fields/sourceValue/SourceValueRoutine.tsx — **Redesign:** same inputs, under a small label; "Supprimer ce champ" is a red bin next to each input, "Ajouter un nouveau champ" an outlined button; the inputs, their delete buttons and "Ajouter un nouveau champ" are disabled until a routine is chosen (new); the delete button lines up with its input
-   [x] Precomputed: "Précalcul existant", routine (autocomplete and catalog), "Colonne du label", "Colonne de la valeur" (disabled until a precomputation is picked); warning "Les données précalculées sont vides ou non terminées…" — fields/sourceValue/SourceValuePrecomputed.tsx — **Redesign:** unchanged, except the routine: the card and catalog of the routines, limited to the precomputed ones; disabled inputs have a grey background, as everywhere in the redesign forms
-   [x] Columns: multi-select autocomplete "Colonne(s) existante(s)"; single column in a subresource field — fields/sourceValue/SourceValueFromColumns.tsx, SourceValueFromColumnsForSubResource.tsx — **Redesign:** unchanged
-   [x] Subresource: "Sous-ressource" select and column autocomplete — fields/sourceValue/SourceValueFromSubResource.tsx — **Redesign:** unchanged; the column is disabled until a subresource is chosen (new)
-   [x] Transformers "Opérations de transformation": source-generated ones hidden; drag-sortable (pointer and keyboard); arg chips ("Vide" / "Espace"); edit and delete — fields/transformers/TransformerList.tsx, TransformerListItem.tsx — **Redesign:** same list and rules; each operation is a card as the format and the routine (`ui/ChoiceCard.tsx`): drag handle, name, description, doc link, delete and "Changer" (`change-operation`, opens the catalog and replaces the operation, its settings reset), and its settings inline under it, saved with the field (no dialog). The arg chips are replaced by these inputs, which show the values. under the list, a card as the empty format card: "Aucune opération" (new key `no_operation`), or "Une autre opération ?" once there is one (new), the hint "Les opérations transforment la valeur, l’une après l’autre." (new) and "Ajouter une opération" (`add-operation`)
-   [x] Transformers locked, with a message, for a subresource source without a column — **Redesign:** unchanged
-   [x] "Tout supprimer" (disabled when nothing to remove), confirm "Supprimer toutes les opérations de transformation" — fields/transformers/TransformerRemoveAllDialog.tsx — **Redesign:** same confirmation; a small red "Tout supprimer" next to the title of the section, shown only when there is something to remove
-   [x] Add / edit dialog "Ajouter une opération" / "Modifier une opération": autocomplete "Choisir une opération" with description and doc link, dynamic args (multiline for text), "Annuler" / "confirmer" — fields/transformers/TransformerUpsertDialog.tsx, TransformerArg.tsx — **Redesign:** no dialog: "Ajouter une opération" opens the shared catalog (`fields/transformers/OperationCatalog.tsx`: search (new), descriptions, doc links, current operation marked) and adds the picked operation; its args (multiline for text) are edited in its card. "Annuler" / "confirmer" are replaced by the bar's "Annuler" / "Sauvegarder"

## Affichage

-   [x] "Visible" switch — fields/FieldDisplay.tsx — **Redesign:** unchanged
-   [x] "Afficher avec un format": current format name or "Aucun format appliqué", edit, delete, catalog button (`open-format-catalog`) — FC/formats/FormatEdition.tsx — **Redesign:** "Format" (new key `field_format`) and a card as the service card of the enrichments: the format name, its description, its category, its documentation link, a delete button and "Changer"; without a format "Aucun format", "La valeur s'affiche telle quelle." and "Choisir un format" (`open-format-catalog`). Moved to `fields/FormatEdition.tsx`, its only user
-   [x] Format catalog: category filters ("Tous" … "Autre" last), descriptions, doc links, current format highlighted and scrolled into view, "Annuler"; picking opens the settings — FC/formats/FormatCatalog.tsx — **Redesign:** the shared catalog (`ui/CatalogDialog.tsx`, as the enrichments): search (new), categories with counts ("Autre" last), descriptions, doc links, current format marked and scrolled into view; the close button replaces "Annuler". The old catalog stays for the sub-formats of the list, table and SPARQL formats
-   [x] Format settings "Paramètres du format": "Appliquer un format" select (with "Aucun" and its own catalog), the format's admin component, "Annuler", "confirmer" disabled when args are invalid (new design: settings inline, no dialog) — FC/formats/FormatEditionDialog.tsx, SelectFormat.tsx — **Redesign:** no dialog: picking a format in the catalog applies it, and its settings show under the format card, edited with the field (the bar's "Annuler" / "Sauvegarder" replace "Annuler" / "confirmer"); invalid settings show a message and block the save. The "Appliquer un format" select is replaced by the catalog and the delete button of the card. The settings groups ("Paramètres d'affichage", "Paramètres des données"…) are framed fieldsets with their title, always open, instead of accordions
-   [x] Format preview "Aperçu du Format" on sample data for the 8 Vega chart formats only — FC/formats/utils/components/field-set/FormatFieldSetPreview.tsx — **Redesign:** unchanged
-   [x] Every format admin component keeps all its options (list below) — **Redesign:** same components and options; in the form, the switch, checkbox and radio labels are the size of the inputs, the radio group titles ("Trier par", "Couleur"…) the size of the field labels (`stackedFieldsSx`), and the color picker is aligned with its text input
-   [x] "largeur": 10 to 100, step 10 — fields/FieldWidthInput.tsx — **Redesign:** same input, labelled "Largeur", next to "Visible"
-   [x] "Légender un autre champ": "Champ à légender" with "Aucun" — fields/FieldCaption.tsx — **Redesign:** unchanged, with a small label; before the format, after "Visible" and "Largeur"
-   [x] "Afficher en tant que champ composé": "Champs composant l'affichage", chips reorderable by drag (pointer, keyboard, touch) and removable; missing fields show "Champ manquant" — fields/FieldComposedOf.tsx — **Redesign:** unchanged, with a small label; before the format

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

-   [x] "Ce champ peut être annoté" (default on); other controls hidden when off — fields/FieldAnnotableInput.tsx — **Redesign:** unchanged
-   [x] "Type d'annotation": "Corriger du contenu", "Ajouter du contenu", "Supprimer du contenu" (default on) — fields/FieldAnnotationKind\*.tsx — **Redesign:** same three settings, on by default, as chips (`ui/ToggleChip.tsx`) instead of switches
-   [x] "Format de l'annotation": "Texte libre" / "Liste de valeurs prédéfinies" — fields/FieldAnnotationFormat.tsx — **Redesign:** unchanged
-   [x] List only: "Valeurs prédéfinies" (3–10 rows, "Entrer une valeur par ligne"), "Permettre aux contributeurs de proposer une nouvelle valeur", "Sélecteur _" "Choix unique" / "Choix multiple" — fields/FieldAnnotationFormatList_.tsx — **Redesign:** unchanged

## Sémantique

-   [x] "schéma" autocomplete from the LOV API (lov.linkeddata.es): prefixed name and URI, free values allowed — fields/FieldSchemeInput.tsx — **Redesign:** same autocomplete, labelled "Schéma (URI de la propriété)" (new key `field_scheme_label`); "Suggestions" chips below set dcterms:title, dcterms:description, schema:name or skos:prefLabel (new)
-   [x] "Langue" with "Aucun" and the language list — fields/FieldLanguageInput.tsx — **Redesign:** moved to "Général", next to "Icône(s) du champ", as in the mockup; still not shown for subresource fields
