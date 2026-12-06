# Parity: shell, navigation, login

Step 1. Paths are relative to `packages/admin-app/src` unless they start with `packages/`.

E2E: `login.cy.ts`, `publication.cy.ts` (publish, validation button, job progress), `hiding_value.cy.ts` (sign out), `subresource.cy.ts` (go to published site). Not covered: unpublish, republish.

## Routing, auth, session

-   [x] Hash router; `/` redirects to `/data` — adminIndex.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Private routes `/data`, `/display`, `/annotations`, `/annotations/:annotationId`, `/config`; public `/login` — adminIndex.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Private route redirects to `/login` when the user is not admin — PrivateRoute.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Any API 401 redirects to `/login?page=<current>`, reloads and logs out — packages/frontend-common/fetch/fetchSaga.ts — **Redesign:** unchanged, inside the new shell
-   [x] Login card "Se connecter", subheader "pour modifier le contenu et l'apparence de ce site.", link "Gestion des instances" to `/instances` — LoginAdmin.tsx — **Redesign:** the admin's own page (the public site keeps the shared card): a 360 px card centred on a grey background, the instance after the logo in the top bar, the link below a divider
-   [x] Login fields "Nom d'utilisateur", "Mot de passe" (required, autofocus); "Connexion" disabled until valid, loading state, error alert; after login go to `?page=` or `/` — packages/frontend-common/user/Login.tsx, LoginForm.tsx — **Redesign:** same `useLogin`; labels above the fields, a red banner above them, a full width green "Connexion" with a spinner while signing in
-   [x] Sign out "Déconnexion" (red menu item) calls the logout API — Appbar/Menu.tsx — **Redesign:** last item of the "⋮" menu
-   [x] Initial data load (publication, parsing, subresources, enrichments, precomputed, config) with a progress bar until the first load ends — withInitialData.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Redirect to `/` when fields are loaded and there are none — redirectToDashboardIfNoField.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Tenant from `window.__TENANT__` / `__DBNAME__` (sessionStorage `lodex-tenant`, `lodex-dbName`); page title is the tenant name — adminIndex.tsx, App.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Locale from `navigator.language` (forced to `en` in e2e); MUI and DataGrid locales fr / en — adminIndex.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Toasts bottom-left, 5 s, colored, up to 420 px wide — App.tsx — **Redesign:** unchanged, inside the new shell

## App shell

-   [x] Site-ready alert above the content, closable ("fermer"): "site_generation_done_hint" when online, "site_generation_configured_hint" otherwise; stored in localStorage, forgotten on logout and after a clear — App.tsx, siteGeneration/SiteReadyAlert.tsx — **Redesign:** above the page, in the main column
-   [x] Global blocking progress dialog and site generation popup are mounted app-wide — App.tsx — **Redesign:** still mounted app-wide; the dialog itself keeps its look until it is designed
-   [x] Statistics: "%{smart_count} champ(s) ajouté(s)" and a spinner while the preview is computing — Statistics.tsx — **Redesign:** belongs to the layout pages (step 6), not to the shell: covered in `layout.md`

## App bar

-   [x] Sidebar toggle "Ouvrir le menu" / "Fermer le menu" — Appbar/SidebarToggleButton.tsx (new design: mobile drawer instead) — **Redesign:** no toggle on desktop; below 900 px a "Ouvrir la navigation" button opens the sections in a drawer
-   [x] "LODEX" link to home (new design: goes to Données > Jeu de données) — Appbar/AppBar.tsx — **Redesign:** goes to `/data/existing`, title "Retour au jeu de données"
-   [x] Top-level navigation "Données", "Affichage", "Annotations" with active state (new design: "Sections" in the sidebar, "Affichage" renamed "Mise en page") — AppBar.tsx — **Redesign:** "Sections" group of the sidebar: Données, Mise en page (new key `page_layout`), Annotations
-   [x] Global loading spinner (`state.loading`) — AppBar.tsx — **Redesign:** small spinner on the right of the top bar
-   [x] "Aller aux données publiées" (eye), only when published, opens `/instance/<tenant>`; halo after a site generation (no animation with reduced motion) — Appbar/GoToPublicationButton.tsx — **Redesign:** outlined "Voir le site" button (new key `view_site`), same URL and halo; in the drawer on small screens
-   [x] "Erreurs" button, only when fields are invalid; popover listing each field and its `error_<prop>_<error>` messages; a click opens the field; disabled while fields load — publish/ValidationButton.tsx, ValidationField.tsx — **Redesign:** outlined warning button with its label; the popover now opens below it
-   [x] Not published: "Publier", disabled when a field is invalid, when only `uri` exists, or while publishing — publish/PublishButton.tsx — **Redesign:** same rules; in the drawer on small screens
-   [x] Published, auto-publication off: split button "Republier" with "Dépublier" in the menu — publish/RepublishAndClearButton.tsx — **Redesign:** outlined split button
-   [x] Published, auto-publication on: "Dépublier" — clear/ClearPublishedButton.tsx, publish/PublicationButton.ts — **Redesign:** outlined button

## "⋮" menu

-   [x] Header with the tenant name (or DEFAULT_TENANT) — Appbar/Menu.tsx
-   [x] Modèle > "Importer un modèle": disabled when published, with no dataset, or when fields other than `uri` exist — Appbar/menu/ModelNestedMenu.tsx — **Redesign:** same items and rules, in a flat menu with group titles instead of hover sub-menus (they did not work on touch screens)
-   [x] Modèle > "Exporter le modèle", "Effacer le modèle": disabled only with no dataset and no fields — ModelNestedMenu.tsx — **Redesign:** same items and rules, in a flat menu with group titles instead of hover sub-menus (they did not work on touch screens)
-   [x] Annotations > "Importer des annotations" (file picker), "Exporter les annotations" (disabled with 0 annotations) — Appbar/menu/AnnotationNestedMenu.tsx — **Redesign:** same items and rules, in a flat menu with group titles instead of hover sub-menus (they did not work on touch screens)
-   [x] Avancé > "Exporter le jeu de données" (disabled with no dataset, opens a dialog), "Effacer la base de données" (always enabled), "Effacer les tâches de fond" (toast "Toutes les tâches de fond ont été effacées") — Appbar/menu/AdvancedNestedMenu.tsx — **Redesign:** same items and rules, in a flat menu with group titles instead of hover sub-menus (they did not work on touch screens)
-   [x] "Configuration" goes to `/config` — Menu.tsx
-   [x] Model import toasts: "Votre modèle n'a pas pu être chargé…", "Modèle importé avec succès" (resets the config query), warning "Le thème %{theme} n'est pas disponible sur ce serveur…" — Menu.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Annotation import / export toasts — see [annotations.md](./annotations.md) — **Redesign:** unchanged, inside the new shell

## Job progress (socket)

-   [x] Shown for import, enrichment, precomputed and publication jobs: spinner or warning icon, label, status caption, sublabel, saved lines, determinate bar — Appbar/JobProgress.tsx — **Redesign:** a chip in the top bar (icon, label, percentage); a click opens the detail: status caption, sublabel, saved lines, bar
-   [x] Cancel, hidden while uploading and for precomputations; confirm "Annuler la publication / l'enrichissement / le précalcul / l'import en cours ?" with "Annuler" / "Accepter" — JobProgress.tsx, Appbar/CancelProcessDialog.tsx — **Redesign:** "Annuler" button in the detail popover, same confirmation
-   [x] Toasts: cancelled with success, "erreur : <msg>", import error with expandable detail, warning "Fichiers non importés : %{names}" — JobProgress.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Auto-republish after a successful import while published; data reloads on job events — JobProgress.tsx — **Redesign:** unchanged, inside the new shell
-   [x] Blocking progress dialog for non-background tasks: status title, determinate or indeterminate bar, "x / y symbol label"; error variant "L'opération a été annulée à cause d'une erreur" can be closed; current progress fetched at login — progress/Progress.tsx, progress/sagas.ts — **Redesign:** a small dialog with a spinner before the status; numbers grouped by locale ("1 200 / 3 400") and the percentage on the right. The error variant gets an alert icon, a red banner and a "Fermer" button: closing it by the backdrop or Escape did not hide it before, since the dialog kept its own copy of the progress

## Sidebar

-   [x] Shown on `/data`, `/config`, `/display` — Sidebar/Sidebar.tsx — **Redesign:** shown on every page once logged in; on `/annotations` and `/config` only the sections
-   [x] Data items "Données", "Enrichissements", "Précalculs", "Ressources cachées" (only when published) — Sidebar.tsx — **Redesign:** "Jeu de données" (key `dataset`), "Enrichissements", "Précalculs", "Ressources cachées" (only when published)
-   [x] Display items "Page d'accueil", "Ressource principale", "Sous-ressources", "Graphiques", "Recherche et facettes" — Sidebar.tsx
-   [x] Collapsible (205 / 50 px), active item marked — Sidebar.tsx — **Redesign:** a button at the bottom folds the 226 px sidebar to its icons (56 px), their names in tooltips, the active one still marked; the choice is remembered in the browser. Folded, a list entry (precomputed data, subresources) unfolds the sidebar on its entries. Small screens keep the drawer

## Not in the current admin

-   No keyboard shortcuts, no language switch, no theme switch, no responsive layout.
