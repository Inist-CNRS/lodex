import config from 'config';
import Koa from 'koa';
import mount from 'koa-mount';
import route from 'koa-route';
import merge from 'lodash/merge';
import path from 'path';
import { REPO_ROOT } from '../paths';
import api from './api';
import customPage from './customPage';
import embedded from './embedded';
import front from './front';
import rootAdmin from './rootAdmin';
import startInstance, { requireActivation } from './startInstance';
import webhook from './webhook';
import auth from './auth';
import authMiddleware from '../services/authMiddleware';

import fs from 'fs';
import { cloneDeep } from 'lodash';
import configTenantDefault from '../../../../configTenant.json';
import {
    AI_SEARCH_MENU_ROLE,
    DEFAULT_TENANT,
    isAiSearchAvailable,
} from '@lodex/common';
import repositoryMiddleware, {
    mongoRootAdminClient,
} from '../services/repositoryMiddleware';

const simulatedLatency = config.has('simulatedLatency')
    ? config.get('simulatedLatency')
    : 0;

const app = new Koa();

// @ts-expect-error TS(2697): An async function or method must return a 'Promise... Remove this comment to see the full error message
const simulateLatency = (ms: any) => async (ctx: any, next: any) => {
    await new Promise((resolve: any) => setTimeout(resolve, ms));
    await next();
};

if (simulatedLatency) {
    app.use(simulateLatency(simulatedLatency));
}

app.use(mongoRootAdminClient);
app.use(mount('/rootAdmin', rootAdmin));
app.use(mount('/startInstance', startInstance));
// /auth n'existe que si l'authentification fédérée est activée : sinon le
// callback installerait un cookie que rien n'a vérifié
if (config.get('forwardAuth.enabled') === true) {
    // before the 404 middleware: the cookie given to the callback may contain "404"
    app.use(mount('/auth', auth));
}
// the page of the creation form needs the same session as /startInstance,
// and like the API it answers 404 directly when the feature is disabled:
// no point sending the visitor to the Shibboleth login first
// (koa-route takes a single middleware, hence the manual composition)
app.use(
    route.get('/instances/start', async (ctx: any, next: any) => {
        await requireActivation(ctx, () => authMiddleware(ctx, next));
    }),
);

// #######################
// # 404 error middleware
// #######################

const render404IndexHtml = (ctx: any) => {
    ctx.body = fs
        .readFileSync(path.join(REPO_ROOT, 'packages/api/404.html'))
        .toString();
};

// Create a middleware that will check if the current url contains a tenant exisiting in the database
// If not, it will redirect to the an 404 error page
app.use(async (ctx: any, next: any) => {
    const { url } = ctx.request;

    // If url is 404 and doesnt contains api/ we skip all middlewares
    if (url.match(/404/) && !url.match(/api/)) {
        render404IndexHtml(ctx);
        return;
    }

    // eslint-disable-next-line no-useless-escape
    const matchInstance = url.match(/instance\/([^\/]*)(.*)/);
    // If url is /instances we pass to the next middleware
    if (!matchInstance) {
        await next();
        return;
    }

    const [, tenantSlug] = matchInstance;
    const tenantInfo = await ctx.tenantCollection.findOneByName(
        tenantSlug.toLowerCase(),
    );
    // reused by the /api tenant check, to avoid looking the tenant up twice
    ctx.tenantInfo = tenantInfo;
    if (!tenantInfo && tenantSlug !== DEFAULT_TENANT) {
        ctx.redirect('/404');
        return;
    }

    await next();
});

// ############################
// # CURRENT CONFIG MIDDLEWARE
// ###########################
app.use(repositoryMiddleware);
export const configTenantInstanceMiddleware = async (ctx: any, next: any) => {
    const configTenant = await ctx.configTenantCollection.findLast();

    ctx.configTenant = merge(
        cloneDeep(configTenantDefault),
        configTenant || {},
    );

    const menu = []
        .concat(configTenant?.front?.menu)
        .filter(Boolean)
        .filter(
            (item: any) =>
                isAiSearchAvailable(ctx.configTenant.aiSearch) ||
                item.role !== AI_SEARCH_MENU_ROLE,
        );

    ctx.configTenant.leftMenu = menu
        .filter((item: any) => item.position)
        .filter(({ position }: any) => position === 'left');
    ctx.configTenant.rightMenu = menu
        .filter((item: any) => item.position)
        .filter(({ position }: any) => position === 'right');
    ctx.configTenant.advancedMenu = menu
        .filter((item: any) => item.position)
        .filter(
            ({ position }: any) =>
                position === 'advanced' ||
                position === 'top' ||
                position === 'bottom',
        );
    ctx.configTenant.customRoutes = []
        .concat(configTenant?.front?.menu)
        .filter(Boolean)
        .filter((item: any) => item.role)
        .filter(({ role }: any) => role === 'custom')
        .map(({ link }: any) => link);

    ctx.configTenant.advancedMenuButton =
        configTenant?.front?.advancedMenuButton;

    ctx.configTenant.breadcrumb = []
        .concat(configTenant?.front?.breadcrumb)
        .filter(Boolean);
    await next();
};

app.use(configTenantInstanceMiddleware);

app.use(mount('/webhook', webhook));
app.use(mount('/embedded', embedded));
app.use(mount('/api', api));

app.use(route.get('/customPage/', customPage));

app.use(mount('/', front));

export default app;
