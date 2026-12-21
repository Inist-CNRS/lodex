import { getTenantMaxSize } from '@lodex/common';
import bullBoard from '../bullBoard';
import { deleteWorkerQueue, getOrCreateWorkerQueue } from '../workers';
import { insertConfigTenant } from './configTenant';
import { bumpDataVersion } from './dataVersion';
import getLogger from './logger';
import mongoClient, { mongoDatabasePrefix } from './mongoClient';
import { invalidateRepositories } from './repositoryMiddleware';

export const checkNameTooLong = (value: string) => {
    const prefix = mongoDatabasePrefix(value);
    if (!prefix) return;
    return value.length > getTenantMaxSize(prefix);
};

type NewTenant = {
    name: string;
    description: string;
    author: string;
    username: string;
    password: string;
};

export const createTenant = async (
    tenantCollection: any,
    { name, description, author, username, password }: NewTenant,
) => {
    await tenantCollection.create({
        name,
        description,
        author,
        username,
        password,
        createdAt: new Date(),
    });

    // Open configTenant files as json and save it in mongo
    await insertConfigTenant(name);

    getOrCreateWorkerQueue(name, 1);
    // a tenant deleted then created again under its name has new data
    bumpDataVersion(name);
};

export const removeTenant = async (
    tenantCollection: any,
    tenant: any,
    deleteDatabase: boolean,
) => {
    try {
        deleteWorkerQueue(tenant.name).then();
        bullBoard.removeDashboardQueue(tenant.name);
    } catch (e) {
        const logger = getLogger(tenant.name);
        logger.warn(
            `Failed to delete in queue for one tenant (${tenant.name})`,
            e,
        );
    }
    if (deleteDatabase) {
        const db = await mongoClient(tenant.name);
        await db.dropDatabase();
        invalidateRepositories(tenant.name);
    }
    await tenantCollection.deleteOne(tenant);
};
