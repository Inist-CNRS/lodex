import Koa from 'koa';
import config from 'config';
import mount from 'koa-mount';
import route from 'koa-route';
import cors from 'kcors';
import compress from 'koa-compress';
import koaQs from 'koa-qs';
import moment from 'moment';
import { KoaAdapter } from '@bull-board/koa';
import toobusy from 'toobusy-js';
import { runInBlockedContext, startBlockedMonitor } from './blockedMonitor';
import {
    startCpuLagProfiler,
    stopCpuLagProfiler,
    onBlockedEvent,
    isProfilerBusy,
} from './cpuLagProfiler';

// @ts-expect-error TS(2792): Cannot find module
import ezs from '@ezs/core';
import Lodex from '@ezs/lodex';
// @ts-expect-error TS(2792): Cannot find module '@ezs/basics'. Did you mean to ... Remove this comment to see the full error message
import Basics from '@ezs/basics';
// @ts-expect-error TS(2792): Cannot find module
import Analytics from '@ezs/analytics';
import Transformers from '@ezs/transformers';
import controller from './controller';
import staticController from './controller/static';
import testController from './controller/testController';
import progress from './services/progress';
import { getOrCreateWorkerQueue } from './workers';
// @ts-expect-error TS(2792): Cannot find module '@uswitch/koa-prometheus'. Did ... Remove this comment to see the full error message
import Meter, { collectMetrics } from '@uswitch/koa-prometheus';
// @ts-expect-error TS(2792): Cannot find module '@uswitch/koa-tracer'. Did you ... Remove this comment to see the full error message
import tracer, { eventTrace, eventError } from '@uswitch/koa-tracer';
// @ts-expect-error TS(2792): Cannot find module '@uswitch/koa-access'. Did you ... Remove this comment to see the full error message
import access, { eventAccess } from '@uswitch/koa-access';
import getLogger, { getHttpLogger } from './services/logger';
import { MASK, sanitizeUrlForLog } from './services/sanitizeUrlForLog';
import tenant from './models/tenant';
import {
    isSweepingProcess,
    startSiteGenerationSweep,
} from './services/siteGeneration/sweep';
import mongoClient from './services/mongoClient';
import bullBoard from './bullBoard';
import { DEFAULT_TENANT } from '@lodex/common';
import { insertConfigTenant } from './services/configTenant';
import { tmpdir } from 'node:os';
import { isAbandonedEzsPipelineError } from './services/abandonedEzsPipeline';

// settings as the same of the ezs server (see workers/index.js)
ezs.settings.feed.timeout = config.get('ezs.timeout');
ezs.settings.cacheEnable = config.get('ezs.cacheEnable');
ezs.settings.cacheDelay = config.get('ezs.cacheDelay');
// the ezs cache was created on import with EZS_CACHE_DELAY (1 hour by
// default): the setting above does not reach it
ezs.getCache().maxAge = Number(config.get('ezs.cacheDelay')) * 1000;
ezs.settings.mainStatement = config.get('ezs.mainStatement.workers');
ezs.settings.encoding = config.get('ezs.encoding');
ezs.use(Basics);
ezs.use(Analytics);
ezs.use(Lodex);
ezs.use(Transformers);

const meters = Meter([], { loadStandards: true, loadDefaults: true });

// blocked-at raised it for the whole process: the dev logs keep long stacks
if (process.env.NODE_ENV !== 'production') {
    Error.stackTraceLimit = 50;
}

// Detects slow synchronous execution and the request or job it ran for. The
// CPU profile (cpuLagProfiler) tells which code it was.
if (config.get('blocked.enabled')) {
    startBlockedMonitor(config.get('blocked.threshold'), (time, context) => {
        // Restarting the CPU profiler (every rotation) blocks ~200ms by itself:
        // not an incident, and it must not trigger a profile dump.
        if (isProfilerBusy()) {
            return;
        }
        getLogger().error(`Blocked for ${Math.round(time)}ms in ${context}`);
        onBlockedEvent();
    });
}

// set 503 error parameter
if (config.get('toobusy.enabled')) {
    toobusy.maxLag(config.get('toobusy.maxLag'));
    toobusy.interval(config.get('toobusy.interval'));
}
startCpuLagProfiler({
    enabled: config.get('cpuLagProfiler.enabled'),
    dumpDir: tmpdir(),
});
// A SIGTERM listener cancels the default exit: once removed (once), the signal
// sent again stops the process as usual (tsx watch, docker stop wait for it)
process.once('SIGTERM', () => {
    stopCpuLagProfiler();
    process.kill(process.pid, 'SIGTERM');
});

// KoaQs use qs to parse query string. There is an default limit of 20 items in an array. Above this limit, qs will transform the array into an key/value object.
// We need to increase this limit to 1000 to be able to handle the facets array in the query string.
// https://github.com/ljharb/qs#parsing-arrays
// @ts-expect-error The third argument of koaQs is not defined in the type definition, but it is supported.
const app = koaQs(new Koa(), 'extended', { arrayLimit: 1000 });

// Lodex is expected to run behind reverse proxies (ezmaster): ctx.ip is the
// client address they appended to X-Forwarded-For, not a proxy's (the AI
// search rate limit counts per ip). Only the last `proxyHops` addresses are
// trusted (one per proxy, default 1): the ones before are sent by the client
// and could be forged. With no proxy in front, set it to 0: X-Forwarded-For
// is then ignored, since the client could write anything in it.
const proxyHops = Number(config.get('proxyHops'));
app.proxy = proxyHops > 0;
if (app.proxy) {
    app.maxIpsCount = proxyHops;
}

// names the request in the blocked event loop reports (no query string: it
// can hold tokens)
app.use((ctx, next) => {
    const tenantHeader = ctx.get('X-Lodex-Tenant');
    return runInBlockedContext(
        `${ctx.method} ${ctx.path}${tenantHeader ? ` (${tenantHeader})` : ''}`,
        next,
    );
});

// Prometheus metrics
// to enable koa-prometheus log process.env.DEBUG_KOA = true;
app.use(tracer());
app.use(access(['id', 'trace', 'errors', 'meters']));
collectMetrics({ prefix: '' }); // no prefix to be compatible with standard dashboards
app.use(async (ctx, next) => {
    await next();
    if (!ctx._matchedRoute) {
        ctx._matchedRoute = ctx.path; // fallback, sans query string ni id dynamique
    }
});
app.use(meters.middleware); // The middleware that makes the meters available
app.use(
    route.get('/metrics', async (ctx) => {
        ctx.body = await meters.print();
    }),
);

app.on(eventAccess, (ctx, extra) => meters.automark({ ...ctx, ...extra }));
app.on(eventTrace, (ctx, extra) => meters.automark({ ...ctx, ...extra }));
app.on(eventError, () => meters.koaErrorsPerSecond.mark(1));

if (config.get('activateLagCheck')) {
    app.use(function* koaToobusy(this: any, next: any) {
        if (toobusy()) {
            this.status = 503;
            this.body = 'Server is too busy, try again later.';
            return;
        }
        yield* next;
    });
}
app.use(cors({ credentials: true }));

// Compresses dynamic responses (HTML, JSON). Front builds are precompressed,
// koa-compress skips responses that already have a Content-Encoding.
app.use(compress());

// Static assets first: no tenant, Mongo or Redis lookup for JS/CSS/images
app.use(mount('/', staticController));

function extractTenantFromUrl(url: any) {
    const match = url.match(/\/instance\/([^/]+)/);
    return match ? match[1].toLowerCase() : null;
}

const setTenant = async (ctx: any, next: any) => {
    if (extractTenantFromUrl(ctx.request.url)) {
        ctx.tenant = extractTenantFromUrl(ctx.request.url);
    } else if (ctx.get('X-Lodex-Tenant')) {
        ctx.tenant = ctx.get('X-Lodex-Tenant');
    } else {
        ctx.tenant = DEFAULT_TENANT;
    }

    progress.initialize(ctx.tenant);
    await next();
};

app.use(setTenant);

// ############################
// # START QUEUE AND BULL BOARD
// ############################

// Create an bull board instance
const serverAdapter = new KoaAdapter();
serverAdapter.setBasePath('/bull');
const initQueueAndBullDashboard = async () => {
    bullBoard.initBullBoard(serverAdapter);
    // Get current tenants
    const adminDb = await mongoClient('admin');
    const tenantCollection = await tenant(adminDb);

    const tenants = await tenantCollection.findAll();
    tenants.forEach((tenant: any) => {
        getOrCreateWorkerQueue(tenant.name, 1);
    });
    // if tenant `default` is not in the database, we add it
    if (!tenants.find((tenant: any) => tenant.name === DEFAULT_TENANT)) {
        await tenantCollection.create({
            name: DEFAULT_TENANT,
            description: 'Instance par défaut',
            author: 'Root',
            username: 'admin',
            password: 'secret',
            createdAt: new Date(),
        });
        getOrCreateWorkerQueue(DEFAULT_TENANT, 1);
    }
    insertConfigTenant(DEFAULT_TENANT);
};

initQueueAndBullDashboard();

if (process.env.NODE_ENV !== 'test' && isSweepingProcess()) {
    startSiteGenerationSweep();
}

// Display It only in development mode or if activateBullDashboard is true
if (config.get('activateBullDashboard')) {
    app.use(serverAdapter.registerPlugin());
}

// ############################
// # END QUEUE AND BULL BOARD
// ############################

if (process.env.EXPOSE_TEST_CONTROLLER) {
    app.use(mount('/tests', testController));
}

// worker job
app.use(async (ctx: any, next: any) => {
    // ctx.job is only read by mutation routes (publishFacets): skip the Redis call for reads
    if (ctx.method === 'GET' || ctx.method === 'HEAD') {
        return await next();
    }
    try {
        const activeJobs =
            (await getOrCreateWorkerQueue(ctx.tenant, 1).getActive()) || null;

        if (!activeJobs) {
            return await next();
        }

        const filteredActiveJobs = activeJobs.filter(
            (job: any) => job.data.tenant === ctx.tenant,
        );
        ctx.job = filteredActiveJobs[0];
    } catch (e) {
        const logger = getLogger(ctx.tenant);
        logger.error(`An error occured on loading running job`, e);
    }
    await next();
});

// server logs
app.use(async (ctx: any, next: any) => {
    const requestReceived = moment();
    await next();

    // Never log credentials: the authorization header holds a token (only its
    // scheme is kept), and the url/referer can carry one in the query string
    // (the Shibboleth callback arrives as /auth/callback?cookie=_shibsession_...=...)
    const authorization = ctx.get('authorization');
    const authorizationScheme = authorization.includes(' ')
        ? authorization.slice(0, authorization.indexOf(' '))
        : MASK;

    getHttpLogger().info('http_request', {
        ip: ctx.request.ip,
        user: authorization ? authorizationScheme : '-',
        date: requestReceived.toISOString(),
        method: ctx.request.method,
        url: sanitizeUrlForLog(ctx.url),
        httpVersion: ctx.req.httpVersion,
        status: ctx.status,
        size: ctx.response.length || 0,
        referer: sanitizeUrlForLog(ctx.get('referer')) || '-',
        ua: ctx.get('user-agent') || '-',
    });
});

app.use(function* (this: any, next: any) {
    try {
        yield next;
    } catch (err) {
        this.state.errorsCount = 1;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        this.status = err.status || 500;
        // @ts-expect-error TS(2571): Object is of type 'unknown'.
        this.body = err.message;
        const logger = getLogger();
        logger.error('Catch error', err);
    }
});

app.use(mount('/', controller));

app.on('uncaughtException', (error: any) => {
    const logger = getLogger();
    logger.error('Uncaught Exception', error);
});

process.on('unhandledRejection', (error: any) => {
    const logger = getLogger();
    logger.error('Uncaught Rejection', error);
});

// the only uncaughtException listener: loggers must not add one each (one per tenant)
process.on('uncaughtException', (error: any) => {
    const logger = getLogger();
    logger.error('Uncaught Exception', error);
    if (isAbandonedEzsPipelineError(error)) {
        return;
    }
    // state is unknown after an uncaught exception: let pm2 restart the process
    process.exit(1);
});

export default app;
