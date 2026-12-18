import type { AppContext } from '../repositoryMiddleware';

/**
 * The AI search names its precomputed: follows a rename (`nextName`), or
 * forgets a deleted precomputed (`nextName` null), which makes the AI search
 * unavailable until the admin picks another one.
 */
export const followAiSearchPrecomputed = async (
    ctx: AppContext<any, any>,
    previousName: string | null | undefined,
    nextName: string | null,
) => {
    if (
        !previousName ||
        previousName === nextName ||
        ctx.configTenant?.aiSearch?.precomputedName !== previousName
    ) {
        return;
    }
    await ctx.configTenantCollection.updateMany(
        { 'aiSearch.precomputedName': previousName },
        { $set: { 'aiSearch.precomputedName': nextName } },
    );
};
