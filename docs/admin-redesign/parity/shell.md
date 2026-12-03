# Parity: shell, navigation, login

Step 1. Paths are relative to `packages/admin-app/src` unless they start with `packages/`.

E2E: `login.cy.ts`, `publication.cy.ts` (publish, validation button, job progress), `hiding_value.cy.ts` (sign out), `subresource.cy.ts` (go to published site). Not covered: unpublish, republish.

## Routing, auth, session

-   [ ] Hash router; `/` redirects to `/data` — adminIndex.tsx
-   [ ] Private routes `/data`, `/display`, `/annotations`, `/annotations/:annotationId`, `/config`; public `/login` — adminIndex.tsx
-   [ ] Private route redirects to `/login` when the user is not admin — PrivateRoute.tsx
-   [ ] Any API 401 redirects to `/login?page=<current>`, reloads and logs out — packages/frontend-common/fetch/fetchSaga.ts
-   [ ] Login card "Se connecter", subheader "pour modifier le contenu et l'apparence de ce site.", link "Gestion des instances" to `/instances` — LoginAdmin.tsx
-   [ ] Login fields "Nom d'utilisateur", "Mot de passe" (required, autofocus); "Connexion" disabled until valid, loading state, error alert; after login go to `?page=` or `/` — packages/frontend-common/user/Login.tsx, LoginForm.tsx
-   [ ] Sign out "Déconnexion" (red menu item) calls the logout API — Appbar/Menu.tsx
-   [ ] Initial data load (publication, parsing, subresources, enrichments, precomputed, config) with a progress bar until the first load ends — withInitialData.tsx
-   [ ] Redirect to `/` when fields are loaded and there are none — redirectToDashboardIfNoField.tsx
-   [ ] Tenant from `window.__TENANT__` / `__DBNAME__` (sessionStorage `lodex-tenant`, `lodex-dbName`); page title is the tenant name — adminIndex.tsx, App.tsx
-   [ ] Locale from `navigator.language` (forced to `en` in e2e); MUI and DataGrid locales fr / en — adminIndex.tsx
-   [ ] Toasts bottom-left, 5 s, colored, up to 420 px wide — App.tsx

## App shell

-   [ ] Site-ready alert above the content, closable ("fermer"): "site_generation_done_hint" when online, "site_generation_configured_hint" otherwise; stored in localStorage, forgotten on logout and after a clear — App.tsx, siteGeneration/SiteReadyAlert.tsx
-   [ ] Global blocking progress dialog and site generation popup are mounted app-wide — App.tsx
-   [ ] Statistics: "%{smart_count} champ(s) ajouté(s)" and a spinner while the preview is computing — Statistics.tsx

## App bar

-   [ ] Sidebar toggle "Ouvrir le menu" / "Fermer le menu" — Appbar/SidebarToggleButton.tsx (new design: mobile drawer instead)
-   [ ] "LODEX" link to home (new design: goes to Données > Jeu de données) — Appbar/AppBar.tsx
-   [ ] Top-level navigation "Données", "Affichage", "Annotations" with active state (new design: "Sections" in the sidebar, "Affichage" renamed "Mise en page") — AppBar.tsx
-   [ ] Global loading spinner (`state.loading`) — AppBar.tsx
-   [ ] "Aller aux données publiées" (eye), only when published, opens `/instance/<tenant>`; halo after a site generation (no animation with reduced motion) — Appbar/GoToPublicationButton.tsx
-   [ ] "Erreurs" button, only when fields are invalid; popover listing each field and its `error_<prop>_<error>` messages; a click opens the field; disabled while fields load — publish/ValidationButton.tsx, ValidationField.tsx
-   [ ] Not published: "Publier", disabled when a field is invalid, when only `uri` exists, or while publishing — publish/PublishButton.tsx
-   [ ] Published, auto-publication off: split button "Republier" with "Dépublier" in the menu — publish/RepublishAndClearButton.tsx
-   [ ] Published, auto-publication on: "Dépublier" — clear/ClearPublishedButton.tsx, publish/PublicationButton.ts

## "⋮" menu

-   [ ] Header with the tenant name (or DEFAULT_TENANT) — Appbar/Menu.tsx
-   [ ] Modèle > "Importer un modèle": disabled when published, with no dataset, or when fields other than `uri` exist — Appbar/menu/ModelNestedMenu.tsx
-   [ ] Modèle > "Exporter le modèle", "Effacer le modèle": disabled only with no dataset and no fields — ModelNestedMenu.tsx
-   [ ] Annotations > "Importer des annotations" (file picker), "Exporter les annotations" (disabled with 0 annotations) — Appbar/menu/AnnotationNestedMenu.tsx
-   [ ] Avancé > "Exporter le jeu de données" (disabled with no dataset, opens a dialog), "Effacer la base de données" (always enabled), "Effacer les tâches de fond" (toast "Toutes les tâches de fond ont été effacées") — Appbar/menu/AdvancedNestedMenu.tsx
-   [ ] "Configuration" goes to `/config` — Menu.tsx
-   [ ] Model import toasts: "Votre modèle n'a pas pu être chargé…", "Modèle importé avec succès" (resets the config query), warning "Le thème %{theme} n'est pas disponible sur ce serveur…" — Menu.tsx
-   [ ] Annotation import / export toasts — see [annotations.md](./annotations.md)

## Job progress (socket)

-   [ ] Shown for import, enrichment, precomputed and publication jobs: spinner or warning icon, label, status caption, sublabel, saved lines, determinate bar — Appbar/JobProgress.tsx
-   [ ] Cancel, hidden while uploading and for precomputations; confirm "Annuler la publication / l'enrichissement / le précalcul / l'import en cours ?" with "Annuler" / "Accepter" — JobProgress.tsx, Appbar/CancelProcessDialog.tsx
-   [ ] Toasts: cancelled with success, "erreur : <msg>", import error with expandable detail, warning "Fichiers non importés : %{names}" — JobProgress.tsx
-   [ ] Auto-republish after a successful import while published; data reloads on job events — JobProgress.tsx
-   [ ] Blocking progress dialog for non-background tasks: status title, determinate or indeterminate bar, "x / y symbol label"; error variant "L'opération a été annulée à cause d'une erreur" can be closed; current progress fetched at login — progress/Progress.tsx, progress/sagas.ts

## Sidebar

-   [ ] Shown on `/data`, `/config`, `/display` — Sidebar/Sidebar.tsx
-   [ ] Data items "Données", "Enrichissements", "Précalculs", "Ressources cachées" (only when published) — Sidebar.tsx
-   [ ] Display items "Page d'accueil", "Ressource principale", "Sous-ressources", "Graphiques", "Recherche et facettes" — Sidebar.tsx
-   [ ] Collapsible (205 / 50 px), active item marked — Sidebar.tsx

## Not in the current admin

-   No keyboard shortcuts, no language switch, no theme switch, no responsive layout.
