# Parity: site wizard and site generation

Step 8. Paths are relative to `packages/admin-app/src`. Not in the mockup yet: design first.

E2E: `siteWizard.cy.ts`. `cypress/support/index.ts` sets the wizard-dismissed flag so other specs skip it.

**Out of date since #4018:** the wizard is now a page at `/site-wizard` (welcome, stepper, recap), no longer a dialog, and the generation progress moved into `siteGeneration/SiteGenerationContent.tsx`. Rewrite this checklist from the new code at the start of step 8.

## Entry points

-   [ ] The wizard host wraps `/data/*` but shows only on `/data/existing` — Data.tsx
-   [ ] Opens by itself when the instance has no data and no model, loaders are loaded, no generation is active, the wizard wasn't dismissed — siteWizard/SiteWizardHost.tsx
-   [ ] Dismissal remembered per tenant in localStorage, also after a manual import; a failed manual import clears it — siteWizard/wizardDismissal.ts, upload/sagas/uploadFile.ts
-   [ ] Reopen with `?reopenSiteWizard=retryImport|changeData`, param removed afterwards
-   [ ] Card on the upload page "Générer le site à partir d'un modèle" / "Un modèle prêt à l'emploi configure le site et importe vos données en une fois." — upload/importPage.tsx

## Wizard (dialog, no Escape, no backdrop close)

-   [ ] Header "Bienvenue sur Lodex" / "Générez votre site en quelques clics", chip with the chosen model, progress bar "n/5" — siteWizard/SiteWizard.tsx
-   [ ] Step 1 model: select "Choisir le modèle dans le catalogue", catalog button, hint, empty state "Aucun modèle n'est disponible : configurez le site manuellement."; models filtered by loaders and translations; changing the model resets inputs and theme — siteWizard/ModelStep.tsx, useDisplayableModels.ts
-   [ ] Model catalog: title and description, selected highlighted, "Accéder à la documentation" / "Voir le site de démonstration", "Annuler" — siteWizard/ModelCatalogDialog.tsx
-   [ ] Step 2 data: "Import du jeu de données", doc and demo links, import help clamped to 5 lines (expands on click or focus), tabs limited to the model's import types, "%{limit} Go maximum", "Sélectionnez à nouveau votre ou vos fichiers : %{files}" after a reload; Next needs a valid source — siteWizard/DataStep.tsx, ModelLinks.tsx
-   [ ] Step 3 site info: optional "Titre" and "Sous-titre" — siteWizard/SiteInfoStep.tsx
-   [ ] Step 4 theme: spinner, warning "Les thèmes n'ont pas pu être chargés…", theme from the model ("Recommandé") or `default` — siteWizard/ThemeStep.tsx
-   [ ] Step 5 publication: "Publier automatiquement le site à la fin de la génération" — siteWizard/PublishStep.tsx
-   [ ] Buttons "Précédent" (from step 2), "Générer manuellement le site" (step 1) / "Annuler" (after), "Suivant" / "Générer le site"; all disabled while generating; Next disabled until valid
-   [ ] Leave confirm (when a model is chosen) "Quitter la génération automatique ?" / "Les informations déjà configurées seront perdues."
-   [ ] Error "La génération du site a échoué : %{error}" from step 2, cleared when the model or data change — siteWizard/GenerationError.tsx
-   [ ] Upload view: steps, "Envoi des données : %{progress} %", asks before unload, "Arrêter la génération" → "Annulation…" with confirm — siteWizard/useGenerateSite.ts, uploadSteps.ts
-   [ ] Choices kept in sessionStorage per tenant and run for a retry after reload — siteWizard/wizardMemory.ts

## Generation popup (global)

-   [ ] Polls every 5 s while active or after a fetch error, stops on 401 / 403, admin only; socket events `…-site-generation` and `…-progress` — siteGeneration/useSiteGeneration.ts
-   [ ] Opens for running, publishing, error, stopping; `done` stays open only for a wizard run seen running; addData closes at once — siteGeneration/SiteGenerationDialog.tsx
-   [ ] Header "Génération du site en cours…" / "La génération peut prendre du temps…" — siteGeneration/SiteGenerationHeader.tsx
-   [ ] Steps with done / running / waiting / error icons and a halo on the running one: "Import du jeu de données" ("%{count} lignes importées"), "Import du modèle %{name}", "Paramétrage du site", "Lancement des enrichissements et précalculs" ("Enrichissements %{current}/%{total}", "… en erreur", "En cours : %{names}", "%{name} : nouvelle tentative (%{attempt}/%{max})"), "Publication du site" — siteGeneration/SiteGenerationSteps.tsx, displayedSteps.ts
-   [ ] Error per step with detail; "Réessayer" or "Modifier les données"; failed step scrolled into view; retry disabled while an action runs or while stopping
-   [ ] Retry routing: wizard data error reopens the wizard; addData error goes to `/data/add`
-   [ ] "Arrêter la génération" with confirm, description depending on the state; support line with mailto on step error; "Arrêt en cours… Cela peut prendre un moment."
-   [ ] Toast "L'action a échoué : %{error}"
-   [ ] At the end, fields, publication, subresources, enrichments, precomputed, parsing, config and site model are reloaded; warning toast when the theme is missing
-   [ ] Success "Votre site est prêt" / "Votre site est configuré", fireworks (respects reduced motion), "fermer" and "Voir mon site" — siteGeneration/Fireworks.tsx
-   [ ] Site-ready alert after closing, see [shell.md](./shell.md)
-   [ ] Manual launches refused during a generation (API 409) — see enrichment, precomputed, data
