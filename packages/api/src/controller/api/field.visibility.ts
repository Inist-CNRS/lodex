import { ObjectId, type Collection } from 'mongodb';

type VisibilityContext = {
    request: { body?: unknown };
    field?: Pick<Collection, 'updateMany'>;
    status?: number;
    body?: unknown;
};

export const patchFieldVisibility = async (ctx: VisibilityContext) => {
    const { fieldIds, display } = (ctx.request.body ?? {}) as {
        fieldIds?: unknown;
        display?: unknown;
    };

    if (
        typeof display !== 'boolean' ||
        !Array.isArray(fieldIds) ||
        fieldIds.length === 0 ||
        !fieldIds.every((id) => typeof id === 'string' && ObjectId.isValid(id))
    ) {
        ctx.status = 400;
        ctx.body = { error: 'Invalid field visibility request' };
        return;
    }

    if (!ctx.field) {
        throw new Error('Field repository is unavailable');
    }

    await ctx.field.updateMany(
        { _id: { $in: fieldIds.map((id) => new ObjectId(id)) } },
        { $set: { display } },
    );

    ctx.body = { ok: true };
};
