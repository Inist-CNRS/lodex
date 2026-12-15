# Models catalog

The file `models-catalog.json` lists the ready-to-use LODEX models.
They are offered in the site creation wizard shown when the administration of an empty instance is opened:
the user picks a model, imports a dataset, and LODEX builds the site from the model.

This file only describes the models. The model itself (its fields, enrichments, precomputations…) lives in the archive pointed by `url`.

## Model archives

The model archives are versioned in this repository, in [`archives/`](archives/), one file per model named after its `id` (e.g. `archives/hal2lodex.tar`).
The `url` of a model points to its raw file on GitHub, on the `marmelab` branch:

```
https://raw.githubusercontent.com/Inist-CNRS/lodex/marmelab/src/app/custom/models/archives/<id>.tar
```

This link downloads the archive directly, so it can also be shared with users who want the model file.
The archive is only reachable once it is merged on `marmelab`.

> **When `marmelab` is merged into `master`**: replace `lodex/marmelab/` with `lodex/master/` in every `url` of `models-catalog.json`, in this file, and in `REPO_MODELS_URL` of `packages/common/src/models/modelsCatalog.spec.ts`.

## Model fields

Each model is a JSON object in the `models-catalog.json` array.

| Field               | Required | Description                                                                                                                                                                               |
| ------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | yes      | Unique identifier, in kebab-case (e.g. `hal2lodex`). Used to build the translation keys.                                                                                                  |
| `url`               | yes      | Link to the model archive (`.zip` or `.tar`), starting with `http://` or `https://`.                                                                                                      |
| `loader`            | yes      | Name of the loader used to import the dataset, **without** `.ini` (e.g. `csv-hal2lodex`). It must be one of the loaders enabled on the instance (`scripts.loaders` in the configuration). |
| `doc`               | no       | Link to the model documentation, starting with `http://` or `https://`. Missing or `""`: no link.                                                                                         |
| `demo`              | no       | Link to the demonstration instance, starting with `http://` or `https://`. Missing or `""`: no link.                                                                                      |
| `theme`             | no       | Recommended theme: one theme folder name from `src/app/custom/themes/` (e.g. `"hal-cnrs"`). Missing or `""`: no recommended theme.                                                        |
| `importTypes`       | yes      | Ways to import the dataset offered in the wizard, among `"file"`, `"url"` and `"text"` (free input), at least one. The first one is opened by default.                                    |
| `launchOrder`       | no       | Order in which enrichments and precomputations are launched once the model is applied. See [Launch order](#launch-order).                                                                 |
| `launchEnrichments` | no       | `false`: no enrichment nor precomputation is launched once the model is applied, nor relaunched when data is added; `launchOrder` is then ignored. Missing or `true`: they are launched.  |
| `tags`              | no       | List of tags. `"Disabled"` hides the model from the admin without removing it from the file (e.g. `"tags": ["Disabled"]`). Missing or `[]`: the model is shown.                           |

### Screenshot

The wizard shows a picture of the demonstration site of a model: the file `screenshots/<id>.png` (or `.webp`) of this folder, bundled with the admin. Add it to `packages/admin-app/src/siteWizard/modelScreenshots.ts`. No file: no picture.

## Name and description

The name and the description of a model are **required**, but they are not in the JSON file.
Like precomputers, they are translated in [`src/app/custom/translations.tsv`](../translations.tsv), in English **and** in French, with these keys:

-   `mc_<id>_title`: the model name
-   `mc_<id>_description`: the model description
-   `mc_<id>_import_help` (optional): help shown above the dataset input of the wizard, with a query example at its end if the model takes one. It shows 5 lines, all of it once clicked or focused. Missing in one language: no help.

Each line has three columns separated by tabulations: the key, the English text and the French text, each between double quotes. To break a description or an import help into several lines, press Enter inside the double quotes.

```tsv
"mc_hal2lodex_title"	"HAL2LODEX model"	"Modèle HAL2LODEX"
```

## Launch order

`launchOrder` is a list of steps. Each step has:

-   `name`: the name of the enrichment or precomputation, as defined in the model
-   `type`: `"enrichment"` or `"precomputed"`
-   `position`: an integer starting at `1`
-   `aiSearch` (optional): `true` on the precomputation that builds the AI search. See [AI search](#ai-search).

Steps are launched by increasing position. Steps sharing the same position are launched at the same time. Rules:

-   several precomputations can share a position;
-   one enrichment and several precomputations can share a position;
-   **two enrichments can never share a position.**

Allowed:

```json
[
    { "name": "PrecalculX", "type": "precomputed", "position": 2 },
    { "name": "EnrichissementA", "type": "enrichment", "position": 1 },
    { "name": "EnrichissementB", "type": "enrichment", "position": 2 },
    { "name": "PrecalculY", "type": "precomputed", "position": 2 }
]
```

Forbidden (`EnrichissementA` and `EnrichissementB` are both at position 1):

```json
[
    { "name": "EnrichissementA", "type": "enrichment", "position": 1 },
    { "name": "EnrichissementB", "type": "enrichment", "position": 1 },
    { "name": "PrecalculX", "type": "precomputed", "position": 2 },
    { "name": "PrecalculY", "type": "precomputed", "position": 2 }
]
```

### Step labels

While a site is generated, the admin shows each step by a label. A label is optional and specific to a model: add it in `translations.tsv`, in English and in French, under the key `mc_<id>_<type>_<name>`, where `<type>` is `enrichment` or `precomputed` and `<name>` is the `name` of the step. For example:

```tsv
"mc_hal2lodex_enrichment_KeywordsTeeften"	"English keywords"	"Mots-clés en anglais"
```

Without a label, a step is shown by its rank among the steps of its type that are launched, in launch order (a step of `launchOrder` missing from the model is skipped, without leaving a gap): "Enrichissement 1", "Enrichissement 2"… "Précalcul 1"… Errors and new attempts always add the name of the step, e.g. "Enrichissement 3 (lienHAL)".

### AI search

A model can offer the AI search: the search of its resources by meaning, on the vectors of a precomputation that runs the vectors script (its `webServiceUrl` is `ezs:/precomputed/vectors`). That precomputation is defined in the model archive, like any other; in `launchOrder`, its step carries `"aiSearch": true`:

```json
{
    "name": "thesesVectors",
    "type": "precomputed",
    "position": 12,
    "aiSearch": true
}
```

The wizard then shows a « Recherche IA » screen, on by default:

-   **on**: the step is launched at its position, like the others. Once every step is done, the AI search is turned on, on this precomputation, with its menu item, before the site is published. If the step still fails after its 3 new attempts, the site is generated and published without the AI search, and the generation says why.
-   **off**: the step is not launched, and the AI search stays off.

When data is added to a site with the option « Automatiquement relancer tous les enrichissements et précalculs », the AI search precomputation configured on the instance runs again last, to index the new data. If it fails, the AI search is turned off. Without that option, nothing runs again: the AI search stays as it is and does not find the new data.

Rules:

-   only one step can carry the flag, and it must be a precomputation. Otherwise every flag of the model is ignored: the model is still offered, without the AI search;
-   `"launchEnrichments": false` hides the « Recherche IA » screen too;
-   the flag must be the boolean `true`: `"true"` or `1` are ignored.

The test `packages/common/src/models/modelsCatalog.spec.ts` opens the archive of each model of `archives/` and fails when a precomputation of `launchOrder` that runs the vectors script is not flagged, or when a flagged one does not run it.

## Add, update or remove a model

**Add a model**

1. Add the model archive in `archives/<id>.tar`.
2. Add a new object at the end of the array in `models-catalog.json`, with at least `id`, `url` (see [Model archives](#model-archives)), `loader` and `importTypes`.
3. Add the `mc_<id>_title` and `mc_<id>_description` lines in `src/app/custom/translations.tsv`.
4. If the model needs a new loader, add its `.ini` file in `packages/workers/src/loaders/` and its name in `scripts.loaders` of `config/default.js`.

**Update a model**: replace its archive in `archives/` to change the model itself; edit its object in `models-catalog.json`, and its translations in `translations.tsv` for the name or the description. Do not change its `id` unless you also rename its translation keys.

**Remove a model**: remove its object from `models-catalog.json`, its archive from `archives/` **and** its two lines from `translations.tsv`.

The order of the models in the file is the order in which they are offered.

## When is a model shown?

A model is offered to the user only if:

1. `id`, `url`, `loader` and `importTypes` are filled, and the loader is enabled on the instance;
2. its name and description are translated in English and in French;
3. its launch order, if any, follows the rules above (a wrong `aiSearch` flag does not hide the model: see [AI search](#ai-search));
4. its other optional fields, if filled, have the expected type (`doc` and `demo` are `http(s)` links, `theme` is a text). An empty text `""` or an empty list `[]` is the same as a missing field;
5. no previous model in the file uses the same `id`;
6. it is not tagged `"Disabled"`.

A model that does not follow these rules is accepted in the file and breaks nothing: it is simply not offered.
However, the test `packages/common/src/models/modelsCatalog.spec.ts` fails when the file is not valid JSON, or when one of its models does not follow the format above (this test does not check that the loader is enabled, that the translations exist, nor duplicate ids). It also fails when a `url` points to `archives/` and the file is missing, or when the `aiSearch` flags do not match the precomputations of that archive (see [AI search](#ai-search)). This catches typos in the models shipped with LODEX.

## Full example

```json
{
    "id": "hal2lodex",
    "url": "https://raw.githubusercontent.com/Inist-CNRS/lodex/marmelab/src/app/custom/models/archives/hal2lodex.tar",
    "loader": "csv-hal2lodex",
    "doc": "https://www.lodex.fr/docs/documentation/catalogue-des-modeles/modele-hal2lodex/",
    "demo": "https://catalogue-modeles.lodex.inist.fr/instance/hal2lodex",
    "theme": "hal-cnrs",
    "importTypes": ["file", "url"],
    "launchOrder": [
        { "name": "KeywordsTeeften", "type": "enrichment", "position": 1 },
        { "name": "KeywordsTeeftfr", "type": "enrichment", "position": 2 },
        { "name": "OAunpaywallWS", "type": "enrichment", "position": 3 }
    ]
}
```

```tsv
"mc_hal2lodex_title"	"HAL2LODEX model"	"Modèle HAL2LODEX"
"mc_hal2lodex_description"	"This model builds a ready-to-use LODEX site for exploring and visualizing bibliographic data from HAL. (…)"	"Ce modèle permet de construire un site LODEX prêt à l’emploi pour l’exploration et la visualisation de données bibliographiques provenant de HAL. (…)"
```
