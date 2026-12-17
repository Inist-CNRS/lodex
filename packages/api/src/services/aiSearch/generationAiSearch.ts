import {
    addAiSearchMenuItem,
    getAiSearchPrecomputedName,
    type AiSearchConfig,
} from '@lodex/common';
import type { SiteGenerationStep } from '../../models/siteGeneration';

// `update` replaces the document: the current one is spread back
const updateConfig = async (
    ctx: any,
    change: (current: any) => Record<string, unknown>,
) => {
    const current = await ctx.configTenantCollection.findLast();
    if (!current) {
        return;
    }
    await ctx.configTenantCollection.update(current._id, {
        ...current,
        ...change(current),
    });
};

export const updateAiSearchConfig = (
    ctx: any,
    patch: Partial<AiSearchConfig>,
): Promise<void> =>
    updateConfig(ctx, (current) => ({
        aiSearch: { ...current.aiSearch, ...patch },
    }));

export const enableAiSearch = (
    ctx: any,
    precomputedName: string,
): Promise<void> =>
    updateConfig(ctx, (current) => ({
        aiSearch: {
            ...current.aiSearch,
            enabled: true,
            precomputedName,
        },
        front: {
            ...current.front,
            menu: addAiSearchMenuItem(current.front?.menu),
        },
    }));

/**
 * For a data add: the precomputed of the available AI search runs last, once
 * the other steps have their data.
 */
export const appendAiSearchStep = async (
    ctx: any,
    steps: SiteGenerationStep[],
): Promise<SiteGenerationStep[]> => {
    const current = await ctx.configTenantCollection.findLast();
    const name = getAiSearchPrecomputedName(current?.aiSearch);
    const precomputed = name && (await ctx.precomputed.findOne({ name }));
    if (!precomputed) {
        return steps;
    }
    const targetId = precomputed._id.toString();
    const others = steps.filter((step) => step.targetId !== targetId);
    const previous = steps.find((step) => step.targetId === targetId);
    return [
        ...others,
        {
            name: precomputed.name,
            type: 'precomputed',
            targetId,
            attempts: 0,
            ...previous,
            position:
                steps.reduce(
                    (max, { position }) => Math.max(max, position),
                    -1,
                ) + 1,
            role: 'aiSearch',
        },
    ];
};
