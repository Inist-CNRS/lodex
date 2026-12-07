# Admin redesign

Rebuild the admin (`packages/admin-app`) and the instance management app (`packages/root-admin-app`) on the new design, step by step, without losing a single existing feature. The public site (`packages/public-app`) is out of scope and must not change.

-   Interactive mockup of the target design: https://claude.ai/artifact/6qvwDPYgPKGiT32nZXsBmx (admin, super admin, desktop and mobile).
-   Feature inventory of the current admin, one checklist per area: [`parity/`](./parity).

## Branches

-   The redesign lives on its own long-lived branch, created from the integration branch.
-   Each step below is one or more pull requests **into the redesign branch**, never into the integration branch.
-   The integration branch keeps moving during the redesign. Merge it into the redesign branch at least once a week (`git merge`, not rebase: the branch is shared).
-   After each merge, port the admin changes it brought onto the new design (see [Keeping up with the integration branch](#keeping-up-with-the-integration-branch)).
-   When every step is done and every checklist is ticked, the redesign branch is merged back into the integration branch in one pull request.

## Rules for every step

1. **Parity first.** Every line of the area's checklist in [`parity/`](./parity) is either ticked (implemented in the new design and checked by hand or by a test) or explicitly marked as dropped, with the reason and who agreed. A step is not done while a line is open.
2. **Public site untouched.** The admin uses its own theme (`packages/admin-app`), not `src/app/custom/themes/default/defaultTheme.js`. Do not restyle components of `packages/frontend-common` that the public site also renders; create admin components instead, or check the public site is unchanged.
3. **Same routes and API.** URLs (`/data/...`, `/display/...`, `/annotations/...`, `/config`) and API calls stay the same, so bookmarks, links from the public site (`admin#/data/existing/dataset?uri=…`) and e2e tests keep working. A route change needs a redirect.
4. **Same labels.** Reuse the existing keys of `src/app/custom/translations.tsv`. New labels get a key with both English and French.
5. **Tests.** `npm run test:unit`, `npm run lint:test`, `npm run type-check` pass. The Cypress phases that cover the area pass (selectors in `cypress/support/*` are updated with the markup). Areas that no e2e test covers today are listed in each checklist: check them by hand and, when cheap, add a test.
6. **Usable at every step.** The admin works at the end of each step: screens not yet redesigned keep their current look inside the new shell.
7. **Desktop and mobile.** Each redesigned screen works at phone width (see the mockup's Mobile mode).

## Steps

| #   | Step                                                                                                                                                                                                                            | Parity checklist                                        | In the mockup                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 0   | Foundations: admin theme (colors, typography, density), shared admin components: data grid toolbar and footer, bottom action bar ("dock"), catalog dialog, autocomplete, status chip, confirm dialog, side drawer, section card | —                                                       | All screens                                                                                          |
| 1   | Shell: app bar (logo, job progress with steps, publish / republish / unpublish, validation errors, go to site, "⋮" menu), sidebar (sections then sub-sections), mobile drawer, global dialogs and alerts, login                 | [shell.md](./parity/shell.md)                           | Yes, except login, validation errors, blocking progress dialog                                       |
| 2   | Data: dataset grid, precomputed results, quick edit, upload, hidden resources                                                                                                                                                   | [data.md](./parity/data.md)                             | Grid and quick edit; upload and hidden resources to design                                           |
| 3   | Enrichments: list and form                                                                                                                                                                                                      | [enrichment.md](./parity/enrichment.md)                 | Yes                                                                                                  |
| 4   | Precomputed: list and form                                                                                                                                                                                                      | [precomputed.md](./parity/precomputed.md)               | Yes, except cancel, import and download of results                                                   |
| 5   | Field form: sections, value preview, sources, transformers, format catalog and settings, annotations, semantics                                                                                                                 | [field-form.md](./parity/field-form.md)                 | Sections, value preview, formats; transformers, routines, caption and composed fields to design      |
| 6   | Layout: field grids of every page, new field, bulk delete, published data preview, search and facets, subresources                                                                                                              | [layout.md](./parity/layout.md)                         | Grid, new field, search and facets; overview selects, published data tab, subresource form to design |
| 7   | Annotations: list and detail                                                                                                                                                                                                    | [annotations.md](./parity/annotations.md)               | Yes                                                                                                  |
| 8   | Site wizard and site generation popup                                                                                                                                                                                           | [site-generation.md](./parity/site-generation.md)       | No, to design                                                                                        |
| 9   | Configuration, export dataset, clear and import dialogs                                                                                                                                                                         | [config-and-dialogs.md](./parity/config-and-dialogs.md) | Configuration and menu; dialogs to design                                                            |
| 10  | Instance management (`root-admin-app`), in blue                                                                                                                                                                                 | [root-admin.md](./parity/root-admin.md)                 | Yes                                                                                                  |
| 11  | Clean-up: remove the old admin components no longer used, final mobile pass, merge back                                                                                                                                         | —                                                       | —                                                                                                    |

Steps 3, 4 and 7 only depend on steps 0 and 1 and can be done in parallel by different people.

### To design before the step starts

The mockup does not cover these screens yet. Design them (mockup or sketch, agreed by the team) before starting the step that contains them:

-   Login page (step 1), validation errors popover (step 1), blocking progress dialog (step 1).
-   Upload page, with simplified upload, loader choice and custom loader (step 2); hidden resources page (step 2).
-   Transformers editor, routine catalog, caption and composed fields (step 5).
-   Overview selects ("DATASET - Titre", "DATASET - Description", "SOUS-RESSOURCE - Titre"), "Données publiées" tab, subresource list and form (step 6).
-   Site wizard and site generation popup (step 8).
-   Export dataset, clear and import relaunch dialogs (step 9).

### New in the design

These behaviors do not exist today. They are not parity items but are part of the redesign, so they need their own review:

-   Sidebar showing the sections, then the sub-sections of the current section; "Données précalculées" as an expandable sidebar entry instead of the tab and selector.
-   Job progress with the step name (for example "Publication 2/3").
-   Services catalog with search; column autocomplete over hundreds of columns; value preview in a bottom bar on enrichment, precomputed and field forms.
-   Format catalog with suggestions and search; format settings inline in the field form instead of a dialog (the format preview stays limited to the 8 chart formats that have one today).
-   Page preview in a bottom bar on the layout pages.
-   Mobile layout for the whole admin.

## Keeping up with the integration branch

After each merge of the integration branch into the redesign branch:

1. List the admin changes it brought:

    ```bash
    git log --oneline <previous merge>..<this merge> -- packages/admin-app packages/root-admin-app packages/frontend-common src/app/custom/translations.tsv
    ```

2. For each change, find the area. If the area is already redesigned, port the change to the new components in the same pull request as the merge, or in the next one. If not, nothing to do now: the old screen still has it.
3. Add the new feature to the area's checklist in [`parity/`](./parity), so it is not lost when that area is redesigned.
4. Note the merge in the table below.

| Date       | Integration commit | Admin changes ported                                                                                                                                                               |
| ---------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-04 | 5fbab4cf8          | Wizard page (#4018): minimal app bar and no sidebar on `/site-wizard`, outlined buttons kept. Not redesigned yet: the wizard page (step 8), the theme radio cards (#4020, step 9). |
