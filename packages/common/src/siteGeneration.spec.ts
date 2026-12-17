import { planLaunchOrder, toWaitingLaunchSteps } from './siteGeneration';

describe('planLaunchOrder', () => {
    const launchOrder = [
        { name: 'e', type: 'enrichment' as const, position: 1 },
        {
            name: 'Recherche IA',
            type: 'precomputed' as const,
            position: 2,
            aiSearch: true,
        },
        { name: 'p', type: 'precomputed' as const, position: 3 },
    ];

    it('keeps unknown steps unknown', () => {
        expect(planLaunchOrder(undefined, true)).toBeUndefined();
    });

    it('gives the AI search step its role, at its position', () => {
        expect(planLaunchOrder(launchOrder, true)).toEqual([
            { name: 'e', type: 'enrichment', position: 1 },
            {
                name: 'Recherche IA',
                type: 'precomputed',
                position: 2,
                role: 'aiSearch',
            },
            { name: 'p', type: 'precomputed', position: 3 },
        ]);
    });

    it('leaves the AI search step out without the AI search', () => {
        expect(planLaunchOrder(launchOrder, false)).toEqual([
            { name: 'e', type: 'enrichment', position: 1 },
            { name: 'p', type: 'precomputed', position: 3 },
        ]);
    });
});

describe('toWaitingLaunchSteps', () => {
    it('keeps the role of a step, only when it has one', () => {
        expect(
            toWaitingLaunchSteps([
                { name: 'a', type: 'enrichment', position: 1 },
                {
                    name: 'Recherche IA',
                    type: 'precomputed',
                    position: 2,
                    role: 'aiSearch',
                },
            ]),
        ).toEqual([
            { name: 'a', type: 'enrichment', position: 1, state: 'waiting' },
            {
                name: 'Recherche IA',
                type: 'precomputed',
                position: 2,
                role: 'aiSearch',
                state: 'waiting',
            },
        ]);
    });
});
