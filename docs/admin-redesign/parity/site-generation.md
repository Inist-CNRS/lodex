# Parity: site wizard and site generation

Step 8. Paths are relative to `packages/admin-app/src`.

E2E: `siteWizard.cy.ts` (opens on an empty instance, "Configurer manuellement", "Commencer", dismissal, card of the data page). `cypress/support/index.ts` sets `lodex-site-wizard-dismissed-default` so other specs skip the wizard, unless `SHOW_SITE_WIZARD` is exposed. Not covered: the steps after the first, the generation, retry, stop, success.

Step 8 aligns the wizard page of #4018 with the admin kit, without changing its behaviour: page and step titles at the size of `PageHeader`, section titles at the size of `FormSection`, fields of `stackedFieldsSx`, 13–14px texts, the same buttons as the other pages, and the retry button under its message on phones. The lines are ticked on that basis: the code behind them is unchanged and covered by the unit tests of `siteWizard/` and `siteGeneration/`; the screens were checked by hand on desktop and phone (welcome, the four steps, the recap, a failed import).

## Entry points and routes

-   [x] Route `/site-wizard`, exact, admin only; loads the stores only if not loaded yet, and the loaders — adminIndex.tsx, siteWizard/SiteWizardPage.tsx
-   [x] Progress bar until the loaders settle and the generation is known; redirects to `/data/existing` when the instance has data, unless a wizard generation is shown (running or success)
-   [x] Focused page: app bar with the logo only, no sidebar, no site-ready alert — App.tsx, Appbar/AppBar.tsx
-   [x] Opens by itself from `/data/existing` only (host around `/data/*`): no data, no model besides `uri`, loaders loaded, generation known and not active, not seen ending here, not dismissed, not left for this load — siteWizard/SiteWizardHost.tsx, Data.tsx
-   [x] Card "ou" / "Générer le site à partir d'un modèle" / "Un modèle prêt à l'emploi configure le site et importe vos données en une fois." (`.btn-open-site-wizard`) on the empty upload page, `/data/add` too while the dataset is empty — upload/importPage.tsx, data/DataRoute.tsx, data/DataAddRoute.tsx
-   [x] The card goes to `/site-wizard?fromModel`: no welcome, first model chosen, a draft dropped; param removed from the URL — siteWizard/paths.ts
-   [x] `?reopenSiteWizard=retryImport|changeData` (from a failed data import): opens on "Données" once the catalog loads, `retryImport` sends again; other values ignored; param removed (replace) — siteWizard/SiteWizard.tsx

## Welcome

-   [x] "Nouveau site", "Bienvenue sur Lodex", "Deux façons de créer votre site. Rien n'est définitif…" — siteWizard/WizardWelcome.tsx
-   [x] Highlighted card: chip "Recommandé", "Générer le site à partir d'un modèle", description, "Modèles disponibles : %{names}", "Commencer" (chooses the first model)
-   [x] No model: "Aucun modèle n'est disponible : configurez le site manuellement.", no "Commencer"
-   [x] Card "Configurer manuellement le site", "À choisir si votre modèle n'est pas dans le catalogue.", "Configurer manuellement": no confirm, remembers the dismissal, goes to `/data/existing`

## Stepper and layout

-   [x] Columns stepper / content / aside (aside width kept on every step), stacked below `md` — siteWizard/WizardLayout.tsx
-   [x] Steps "Modèle", "Données", "Personnalisation", "Publication": number, check once done, current highlighted with "En cours" (" · facultatif" on Personnalisation); not clickable — siteWizard/WizardStepper.tsx
-   [x] Done steps show a summary: model name; file names, URL or "Saisie libre" — siteWizard/wizardSummary.ts
-   [x] Header "Étape %{index} sur %{total}" and the step title — siteWizard/SiteWizard.tsx
-   [x] "Précédent" from step 2; "Suivant" disabled until the step is valid; "Générer le site" on the last; both disabled while sending
-   [x] "Quitter l'assistant": confirm "Quitter la génération automatique ?" / "Les informations déjà configurées seront perdues." ("Annuler" / "confirmer") after step 1; to `/data/existing`, not reopened by itself until a reload

## Model

-   [x] "Choisissez un modèle", intro; models filtered by the available loaders and translations — siteWizard/ModelStep.tsx, useDisplayableModels.ts
-   [x] "Rechercher un modèle" (case and accents ignored), "Aucun modèle ne correspond à votre recherche."; empty catalog message
-   [x] Radio cards, 3 / 2 / 1 per row, selected highlighted; a new model resets the data inputs and the theme, opens its first import type
-   [x] "Votre modèle n'est pas dans le catalogue ?" "Configurer manuellement le site": leaves and remembers the dismissal
-   [x] Aside once chosen: title, description, "Données attendues", screenshot ("Site de démonstration du modèle"), "Accéder à la documentation", "Voir le site de démonstration" (new tab) — siteWizard/ModelDetails.tsx

## Data

-   [x] "Import du jeu de données", "Ajoutez les données qui correspondent au modèle."; tabs limited to the model's import types, no loader descriptions, "%{limit} Go maximum"; "Suivant" needs a valid source — siteWizard/DataStep.tsx
-   [x] "Sélectionnez à nouveau votre ou vos fichiers : %{files}" on the file tab when the files were lost with a reload
-   [x] Aside "Données attendues par %{name}", import help clamped to 5 lines (whole on click or focus), documentation and demo links
-   [x] Error "La génération du site a échoué : %{error}" from this step on; cleared by a change of model or data, not of personalization or publication — siteWizard/GenerationError.tsx

## Personalization

-   [x] "Personnalisez votre site", "Nom, description et thème sont facultatifs…" — siteWizard/PersonalizationStep.tsx
-   [x] "Nom et description": "Nom", "Description" (multiline), "Ces informations seront affichées sur la page d'accueil du site."
-   [x] "Thème" with its hint; spinner while the themes load (fetched from the start, no retry), "Suivant" disabled meanwhile — siteWizard/ThemeStep.tsx
-   [x] Theme cards, "Recommandé" on the model's theme; preselected: the model's theme if installed, else `default` — configTenant/ThemeRadioCards.tsx
-   [x] Warning "Les thèmes n'ont pas pu être chargés : le thème recommandé par le modèle, sinon le thème par défaut, sera appliqué"

## Publication

-   [x] "Publication", "Une fois le site généré, souhaitez-vous qu'il soit publié tout de suite ?" — siteWizard/PublishStep.tsx
-   [x] Radio cards "Publier automatiquement" (default) / "Vérifier avant de publier", with their descriptions

## Recap

-   [x] Aside of "Publication": "Votre site", "Modèle", "Données", "Nom du site", "Thème", "Publication" ("Automatique" / "Après vérification"), "—" when empty, "La génération peut prendre du temps." — siteWizard/SiteRecap.tsx
-   [x] "modifier" back to Modèle, Données or Personnalisation
-   [x] Read only next to the upload and the generation; after a reload, only for the run it was sent with

## Generation (upload, progress, errors, stop, retry)

-   [x] "Générer le site" sends the data with model, name, description, theme, auto publish; a second click is ignored — siteWizard/useGenerateSite.ts
-   [x] Upload view: "Génération du site en cours…" / subtitle, progress bar, step cards appearing one by one, "Envoi des données : %{progress} %" — siteWizard/uploadSteps.ts
-   [x] Asks before leaving the page while a file uploads
-   [x] "Arrêter la génération" during a file upload only, confirm "Arrêter la génération ?" / "Les étapes non terminées ne seront pas exécutées…", then "Annulation…" (disabled); a cancel is not an error; after the last chunk it stops the started generation
-   [x] Upload failed: back to the steps with the error
-   [x] Then the server's generation on the page: same header, progress bar (a running step counts half) — siteGeneration/SiteGenerationContent.tsx, displayedSteps.ts
-   [x] "Import du jeu de données" (live import status, "%{count} lignes importées"), "Import du modèle %{name}", "Paramétrage du site" (description by what was filled) — siteGeneration/SiteGenerationSteps.tsx
-   [x] "Lancement des enrichissements et précalculs" when the model launches some (or on its error): "Enrichissements %{current}/%{total}", "… en erreur", "En cours : %{names}", "%{name} : nouvelle tentative (%{attempt}/%{max})"
-   [x] "Publication du site" only with auto publish; "La publication n'a pas abouti : relancez-la"
-   [x] States "En attente" / "En cours" / "Terminé" / "En échec" (icon labels), running step framed with a halo (none with reduced motion)
-   [x] Errors under the failed step with detail, launch errors with the step name; failed step scrolled into view
-   [x] "Réessayer", or "Modifier les données" on a data error (no line, invalid query, source not found, invalid format, loader); disabled while acting or stopping
-   [x] Retry of a wizard data import: generation held until the relaunch answers, then `/site-wizard?reopenSiteWizard=…` — siteGeneration/useSiteGeneration.ts
-   [x] "Arrêter la génération" (disabled while acting or stopping): confirm, "La publication en cours sera annulée." while publishing, "Le site ne sera pas publié." after a failed publication; support line with mailto on a step error
-   [x] "Arrêt en cours… Cela peut prendre un moment." in the confirm and the page; the confirm stays open while stopping
-   [x] Toast "L'action a échoué : %{error}"
-   [x] Generation done or stopped: reloads fields, publication, subresources, enrichments, precomputed, parsing, config and site model; toast "Le thème %{theme} n'est pas disponible : le thème actuel est conservé." — siteGeneration/SiteGenerationDialog.tsx

## Success

-   [x] Only for a wizard generation seen running, until closed; one already done on arrival does not show — siteGeneration/useGenerationDisplay.ts
-   [x] Check mark, "Votre site est prêt" / "La configuration est terminée et le site est publié", or "Votre site est configuré" / "…publiez le site pour le mettre en ligne" — siteGeneration/SiteGenerationSuccess.tsx
-   [x] "Et maintenant ?": eye icon (or Publier button), Affichage tab, Données tab
-   [x] "Voir mon site" (published only, new tab) and "Aller à l'administration": both show the site-ready alert and go to `/data/existing`
-   [x] Fireworks, none with reduced motion — siteGeneration/Fireworks.tsx

## Generation popup (global)

-   [x] Admin only: polls every 5 s while active or after a fetch error (3 retries), stops on 401 / 403; socket `…-site-generation` and `…-progress` (reset on reconnect) — siteGeneration/useSiteGeneration.ts
-   [x] Mounted once: an active wizard generation sends any page to `/site-wizard` — siteGeneration/SiteGenerationDialog.tsx
-   [x] Data add only: dialog of fixed height, no Escape, no progress bar, same steps, stop and retry; closes at once when done; a data retry goes to `/data/add`
-   [x] Data add upload: "Envoi des données…" with its stop — siteGeneration/UploadProgressDialog.tsx, upload/SimplifiedUpload.tsx
-   [x] Manual launches refused during a generation (API 409) — see enrichment, precomputed, data

## Site ready alert

-   [x] After the success page, closable ("fermer"), done or configured hint, `lodex-site-ready-notice-<tenant>` in localStorage, hidden on the wizard page; see [shell.md](./shell.md) — siteGeneration/SiteReadyAlert.tsx

## Persistence: memory, dismissal, reload

-   [x] Draft in sessionStorage `lodex-site-wizard-draft-<tenant>` (step, choices, file names, no pasted text) until sent; a reload reopens that step, or "Données" when the files are lost — siteWizard/wizardMemory.ts
-   [x] Choices in sessionStorage `lodex-site-wizard-choices-<tenant>` with the `runId` once sent: recap and retry after a reload; forgotten when done, stopped or left
-   [x] A reload during a generation shows the generation, not the steps; the data page does not redirect to the wizard while one runs — siteWizard/SiteWizardHost.tsx
-   [x] Dismissal in localStorage `lodex-site-wizard-dismissed-<tenant>`: `true` by the user, `import` by a manual import (file, URL, text), cleared by a failed file import — siteWizard/wizardDismissal.ts, upload/sagas/
-   [x] "Quitter l'assistant" only for this page load (in memory); the data page card resets it
-   [x] Without storage, everything works, without the memory

## Removed by #4018

-   Dropped by #4018 (agreed upstream): Dialog without Escape nor backdrop close → page `/site-wizard`
-   Dropped by #4018 (agreed upstream): Header "Générez votre site en quelques clics", chip of the chosen model, "n/5" bar → stepper and "Étape n sur 4"
-   Dropped by #4018 (agreed upstream): Select "Choisir le modèle dans le catalogue" and the catalog dialog (`ModelCatalogDialog`) → searchable grid and details aside
-   Dropped by #4018 (agreed upstream): Data step doc and demo links (`ModelLinks`) → in the aside
-   Dropped by #4018 (agreed upstream): Step "Titre" / "Sous-titre" (`SiteInfoStep`) → "Nom" / "Description" in Personnalisation
-   Dropped by #4018 (agreed upstream): Separate theme step → in Personnalisation
-   Dropped by #4018 (agreed upstream): Checkbox "Publier automatiquement le site à la fin de la génération" → two radio cards
-   Dropped by #4018 (agreed upstream): Buttons "Générer manuellement le site" / "Annuler" → "Configurer manuellement", the link of the model step, "Quitter l'assistant"
-   Dropped by #4018 (agreed upstream): Wizard progress and success in the global popup ("fermer", "Voir mon site") → on the wizard page; the popup is for a data add only
