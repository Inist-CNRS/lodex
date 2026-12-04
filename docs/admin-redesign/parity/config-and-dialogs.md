# Parity: configuration and global dialogs

Step 9. Paths are relative to `packages/admin-app/src`.

E2E: `search.cy.ts` (settings page), `model.cy.ts`. Not covered: clear dataset, clear model, export dataset.

## Configuration (`/config`)

-   [x] "Chargement...", errors "Impossible de récupérer la configuration" / "Impossible de récupérer les thémes disponible" — configTenant/ConfigTenantForm.tsx
-   [x] "Publication automatique"
-   [x] "Authentification utilisateur": "Utilisateur" with help tooltip, "Nom d'utilisateur" / "Mot de passe" (disabled when unchecked, required when checked); same for "Contributeur"
-   [x] Summary "Le site est privé / public." and the annotation rights sentence
-   [x] "Notifications": "Email pour être notifié des annotations" (email validation) and the SMTP help
-   [x] "Thème de l'application": radio cards, one per theme, with its preview and a "Recommandé" chip (since #4020, was a select); changing it rewrites `front.theme` in the JSON — configTenant/ThemeRadioCards.tsx
-   [x] "Filtre antispam": "Clé client ReCaptcha (publique)", "Clé secrète ReCaptcha" (password), required when active, test help
-   [x] "Autre": "Taille du lot d’enrichissement"
-   [x] "Configuration" JSON editor, error "Le json est invalide"
-   [x] Sticky footer "Annuler" (to `/data`), "Sauvegarder" (shakes when modified, disabled while submitting) — packages/frontend-common/components/SaveButton.tsx
-   [x] Toasts "La configuration a bien été mise à jour." and `config_tenant_update_error` (missing from translations.tsv: add it) — configTenant/useUpdateConfigTenant.ts

## Export dataset

-   [x] Dialog "Quelles données souhaitez-vous exporter ?", multi-select "Sélectionner les données" (columns without `_id`, all preselected), removable chips, "Tout supprimer" / "Tout sélectionner", "Annuler" disabled while exporting, "confirmer" disabled with nothing selected, file streamed — Appbar/menu/ExportDatasetButton.tsx, dump/sagas.ts

## Clear dialogs (dataset, published, model)

-   [x] Titles "Effacer la base de données", "Dépublier", "Effacer le modèle" — Appbar/ClearDialog.tsx
-   [x] Warnings: dataset "Attention, action irréversible !" and full-deletion text; model "listen_up_model"; published "Attention ! Cette action effacera les données publiées en “front”"
-   [x] Dataset only: "Exportez ce que vous souhaitez conserver…" with "Exporter le modèle", shown when a model exists or the theme is customized — configTenant/isThemeCustomized.ts
-   [x] Name check "Entrer ci-dessous le nom du site Lodex : <name>", placeholder "Entrer le nom du site"; "confirmer" only when it matches; Enter submits (dataset and published); loading and error states; server error as helper text (e.g. "jobs_still_running") — clear/sagas.ts
-   [x] After success: dataset goes to `/admin#/data/existing` and reloads; others reload; site-ready notice forgotten
-   [x] Model: toasts "Le modèle a été effacé" / "Le modèle n'a pas été effacé"; unpublishes when published; resets the config query

## Import model

-   [x] Relaunch dialog after importing a model with enrichments and / or precomputations: "L'import a des enrichissements" / "…des précalculs" / "…des enrichissements et des précalculs", description, "confirmer" — Appbar/ImportHasRelaunchDialog.tsx
-   [x] `ImportModelDialog.tsx` ("Importer un modèle existant remplacera le modèle actuel…") is unreachable today (`showImportFieldsConfirmation` is never set): dropped, with its `confirm_import_fields` key

## Rulings

-   Configuration (step 9): the page is a `PageHeader` above the kit's section card, one section per former heading, plus "Configuration avancée" around the JSON editor (light editor of the enrichment rule).
-   Configuration: the checkboxes become switches. "Publication automatique" and "Filtre antispam" say what they do next to their switch; "Utilisateur" and "Contributeur" are blocks that recede while off. The fields stay visible and disabled while their switch is off, as before.
-   Configuration: the passwords stay readable, as before: the administrator gives them to the users.
-   Configuration: the fixed footer is the `ActionDock`. "Cancel" resets the form instead of going to `/data`, as on the other redesigned forms; the sidebar leaves the page. After a save, the page stays and the saved values become the reference ("No changes").
-   Configuration: `config_tenant_update_error` added to `translations.tsv`.
-   Dialogs (step 9): the export, clear and relaunch dialogs use the kit's `FormDialog`, which gains an icon, a width, a notice mode without "Annuler" and props for its buttons. Its body no longer stretches its rows on a phone.
-   Export dataset: the multi-select with chips becomes a searchable checkbox list with a count ("11 colonnes sur 11 sélectionnées") and text links "Tout sélectionner" / "Tout supprimer". The confirm button says what it does ("Exporter 11 colonnes"). The search only filters the list: the hidden columns stay selected.
-   Export dataset: the file is streamed after the dialog closes, so the confirm button, not "Annuler", is disabled while an export runs. `remove_field_from_export` and `export_choose_fields` removed, four `export_*` keys added.
-   Clear dialogs: a warning sign before the title, the warnings in a red banner, the export prompt in its own box, and a red confirm button named after the action ("Effacer la base de données"), disabled while clearing. Enter also submits the model clear, like the two others.
-   Relaunch dialog: an info sign, the description as plain text, and buttons to the "Enrichissements" and "Précalculs" pages for what the model brings. A single "confirmer", as before.
