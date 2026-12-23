// node-config use CJS see https://github.com/node-config/node-config/wiki/Special-features-for-JavaScript-configuration-files
const path = require('node:path');

const [host, port] = String(process.env.MAILER_HOST || 'localhost:1025').split(
    ':',
);
module.exports = {
    port: 3000,
    baseURL: process.env.EZMASTER_PUBLIC_URL || process.env.PUBLIC_URL,
    mongo: {
        uri: String(
            process.env.MONGODB_URI || 'mongodb://localhost:21017/lodex',
        ),
        options: {
            authSource: 'admin',
        },
        maxTimeMS: 60000,
    },
    rootAuth: {
        username: String(process.env.ROOT_LOGIN || 'root'),
        password: String(process.env.ROOT_PASSWORD || 'secret'),
    },
    auth: {
        expiresIn: 10 * 3600, // 10 hours
    },
    cache: {
        max: 500,
        maxAge: 60 * 60, // 1 hour
    },
    uploadDir: 'upload',
    uploadLimit: 5, // en giga
    precomputedResponseTimeout: 2 * 60 * 60 * 1000, // délai (ms) après lequel un précalcul sans réponse du web service passe en erreur
    siteGenerationSweepInterval: 30_000, // intervalle (ms) du passage périodique qui fait avancer les générations de site
    istexApiUrl: 'https://api.istex.fr',
    jsHost: '',
    jsHosts: {
        rootAdmin: '',
        admin: '',
        public: '',
    },
    themesHost: '',
    logger: {
        disabled: false,
        level: 'debug',
        logpath: path.resolve(__dirname, '../log/'),
        accessLogFile: false,
        apacheCombined: false,
    },
    redis: {
        url: String(process.env.REDIS_URL || 'redis://localhost:6379'),
    },
    ezs: {
        url: String(process.env.WORKERS_URL || 'http://localhost:31976'),
        verbose: 'ezs:*,-ezs:debug',
        timeout: 900000, // 15 minutes sans passage de données dans un flux ezs
        cacheEnable: false,
        cacheDelay: 60 * 60 * 12,
        // use detatch to have a thread dedicated to processing the response, otherwise you can simply use “delegate”
        mainStatement: {
            publish: 'delegate',
            enrichment: 'delegate',
            run: 'delegate',
            export: 'delegate',
            workers: 'delegate',
        },
        encoding: '',
    },
    toobusy: {
        enabled: true,
        maxLag: 70,
        interval: 500,
    },
    blocked: {
        enabled: true,
        threshold: 50,
    },
    // Diagnostic only: restarting the V8 profiler every 5s blocks the event loop
    // for ~250ms (it walks all the compiled code), so enable it on purpose.
    cpuLagProfiler: {
        enabled: false,
        threshold: 100,
    },
    tdmservices: {
        reformulate: {
            url: 'https://rag-tool.tdmservices.intra.inist.fr/v1/reformulate',
            timeout: 5000,
        },
        embedding: {
            url: 'https://rag-tool.tdmservices.intra.inist.fr/v1/embedding',
            dimensions: 1024,
            threshold: 0.7,
            timeout: 30000,
            limit: 400,
        },
        rerank: {
            url: 'https://rag-tool.tdmservices.intra.inist.fr/v1/rerank',
            size: 10,
            timeout: 5000,
        },
        rag: {
            url: 'https://rag-tool.tdmservices.intra.inist.fr/v1/rag',
            timeout: 5000,
        },
        // Recherche IA (ai-search.ini) : services RAG en mode historique explicite,
        // l'historique de la discussion est envoyé à chaque appel
        aiSearch: {
            reformulate: {
                url: 'https://rag-tool-2.tdmservices.intra.inist.fr/v1/reformulate',
                timeout: 20000,
            },
            // même modèle (bge-m3) et mêmes vecteurs que tdmservices.embedding, mais calculés
            // par l'API iLaaS en parallèle : embedding traite une question à la fois sur le CPU
            // du serveur (au-delà de 5 questions simultanées, elles expirent). Même serveur que
            // tdmservices.embedding : les vecteurs des questions et du précalcul doivent concorder
            embedding: {
                url: 'https://rag-tool.tdmservices.intra.inist.fr/v1/embedding-api',
                timeout: 30000,
            },
            rerank: {
                url: 'https://rag-tool-2.tdmservices.intra.inist.fr/v1/rerank',
                size: 10,
                // un appel au LLM, qui ne renvoie que des numéros de documents ; sa durée
                // varie beaucoup (jusqu'à 19 s sans charge, 34 s à 10 questions simultanées)
                timeout: 45000,
            },
            rag: {
                url: 'https://rag-tool-2.tdmservices.intra.inist.fr/v1/rag',
                // la génération varie beaucoup selon la charge du LLM (7 à 45 s mesurées
                // pour la même question avec historique) : 60 s ne suffisaient pas toujours
                timeout: 120000,
            },
        },
    },
    // Nombre de reverse proxies devant Lodex (ezmaster…) : ctx.ip est l'adresse
    // ajoutée par le plus lointain d'entre eux dans X-Forwarded-For (app.maxIpsCount).
    // 0 sans proxy devant : X-Forwarded-For est alors ignoré (le client peut le forger).
    // Réglable par déploiement avec PROXY_HOPS.
    proxyHops: Number(process.env.PROXY_HOPS ?? 1),
    aiSearch: {
        documentationUrl: '',
        maxQuestionLength: 2000,
        maxMessages: 100,
        // the turns (question and answer) of the discussion sent with each question
        maxHistoryTurns: 5,
        pollIntervalMs: 2000,
        rateLimit: {
            perIpPerMinute: 10,
            perIpPerDay: 100,
            perTenantPerDay: 2000,
        },
    },
    timeout: 90000, // 1 minute 30 pour essayer de se connecter à un webservices
    // URLConnect coupe tout l'échange (réponse comprise) au bout de son timeout : un flux du
    // service workers (import, export, routine) dure autant que le jeu de données, il n'est
    // pas limité (le plus long délai d'un timer). L'arrêt passe par le fusible.
    workersStreamTimeout: 2 ** 31 - 1,
    streaming: true, // Connexion à un web service via un mode streaming ou non
    alternativePrecomputedBaseUrl: process.env.PRECOMPUTED_URL, // if undefined, baseURL is used
    activateBullDashboard: false, // Active la route /bull pour avoir une vision sur toutes les taches de fond
    activateStartInstance: false, // Active la création d'instance sans authentification (/instances/start/) : à protéger par un proxy qui filtre les accès
    // quota par identité (eppn ou mail) et par jour, en plus du verrou global d'une création toutes les 5 minutes
    startInstanceMaxPerAuthorPerDay: 10,
    activateLagCheck: false, // Active le controle de latence et génére  une erreur 503 le cas écheant
    mail: {
        host,
        port: Number(port),
        from: 'noreply@inist.fr',
    },
    themes: [
        'voscouleurs',
        'void',
        'nougat',
        'inist',
        'cnrs',
        'hal-cnrs',
        'collex-persee',
        'istex',
        'istex-legacy',
        'default',
    ],
    scripts: {
        routines: [
            'all-documents',
            'classif-by',
            'classif-by-v2',
            'close-by',
            'count-all',
            'count-all-v2',
            'carto-all',
            'count-by-fields',
            'count-by-fields-v2',
            'count-distinct-by',
            'count-distinct-by-v2',
            'cross-by',
            'cross-by-v2',
            'cross-by-series',
            'decompose-by',
            'decompose-by-v2',
            'distance-with',
            'distinct-alpha-2-alpha3-from',
            'distinct-alpha-2-alpha3-from-v2',
            'distinct-alpha-3-alpha2-from',
            'distinct-alpha-3-alpha2-from-v2',
            'distinct-alpha-3-ISO3166-1-from',
            'distinct-alpha-3-ISO3166-1-from-v2',
            'distinct-alpha-3-ISO639-from',
            'distinct-alpha-3-ISO639-from-v2',
            'distinct-by-field',
            'distinct-by-field-v2',
            'distinct-by',
            'distinct-by-v2',
            'hierarchy-by',
            'hierarchical-paths-by',
            'ventilate-by',
            'ventilate-by-v2',
            'join-by',
            'distinct-ISO3166-1-alpha2-from',
            'distinct-ISO3166-1-alpha2-from-v2',
            'distinct-ISO3166-1-alpha3-from',
            'distinct-ISO3166-1-alpha3-from-v2',
            'distribute-by-date',
            'distribute-by-date-v2',
            'distribute-by-decadal',
            'distribute-by-decadal-v2',
            'distribute-by-interval',
            'distribute-by-interval-v2',
            'filter',
            'filter-v2',
            'join-by',
            'get-fields',
            'get-fields-v2',
            'graph-by',
            'graph-by-v2',
            'segments-precomputed',
            'segments-precomputed-nofilter',
            'values-precomputed',
            'values-precomputed-nofilter',
            'raw-precomputed-nofilter',
            'raw-precomputed',
            'vsearch-precomputed',
            'vanswer-precomputed',
            'vsimilar-precomputed',
            'group-and-sum-with',
            'group-and-sum-with-v2',
            'group-and-sum-with-series',
            'group-and-statistics-with',
            'hello-world',
            'istex-facet',
            'labeled-resources',
            'pairing-with',
            'pairing-with-v2',
            'percentage-of',
            'refs',
            'select-by',
            'sitemap',
            'sparql-query',
            'sub-resources-asterplot',
            'sub-resources-co-occurrences',
            'syndication-from',
            'syndication',
            'total-of',
            'total-of-v2',
            'tree-by',
            'tree-by-v2',
            'unwind-by',
        ],
        loaders: [
            'blank',
            'bib',
            'csv',
            'csv-semicolon',
            'csv-comma',
            'csv-hal2lodex',
            'tsv',
            'tsv-double-quotes',
            'tsv-wos',
            'txt-wos',
            'rdf',
            'skos',
            'json',
            'json-annotations',
            'json-conditor',
            'json-import',
            'json-istex',
            'json-lodex',
            'json-wordpress',
            'json-datacite',
            'json-openalex',
            'json-inspirehep',
            'json-optimized',
            'json-lines',
            'query-istex',
            'query-conditor',
            'query-conditor-for-halcnrs',
            'query-openalex-for-model',
            'query-theses-fr-for-model',
            'rss',
            'atom',
            'mods',
            'tei',
            'tei-persee',
            'xml',
            'corpus',
            'zip',
            'doi-list',
            'tar-gz',
        ],
        exporters: ['csv', 'csv-full', 'json', 'tsv', 'tsv-full'],
        formatExporters: ['jsonallvalue'],
    },
    forwardAuth: {
        // false : Si active la création publique d'instance est accessible sans authentification
        enabled: false,
        url: 'https://api.istex.fr/authFede',
        // seuls les cookies dont le nom commence ainsi sont acceptés et transmis à authFede
        cookiePrefix: '_shibsession_',
        // taille maximale du paramètre cookie reçu dans l'URL du callback :
        // au-delà, le navigateur le refuserait ou la requête suivante dépasserait
        // la taille max des headers
        maxCookieLength: 4096,
        timeout: 5000,
        cache: {
            ttl: 30_000,
            jitter: 5_000,
            maxsize: 1000,
        },
    },
};
