import { act, renderHook } from '@testing-library/react';
import type { SiteGenerationView } from '@lodex/common';
import { useSiteGeneration } from './useSiteGeneration';
import {
    useGenerationDisplay,
    type GenerationKind,
} from './useGenerationDisplay';

jest.mock('./useSiteGeneration', () => ({ useSiteGeneration: jest.fn() }));

const build = (
    overrides: Partial<SiteGenerationView> = {},
): SiteGenerationView => ({
    status: 'running',
    phase: 'model',
    steps: [],
    launch: null,
    ...overrides,
});

const renderDisplay = (
    kind: GenerationKind,
    generation: SiteGenerationView | null,
) => {
    (useSiteGeneration as jest.Mock).mockReturnValue({ generation });
    const result = renderHook(() => useGenerationDisplay(kind));
    return {
        ...result,
        change: (next: SiteGenerationView | null) => {
            (useSiteGeneration as jest.Mock).mockReturnValue({
                generation: next,
            });
            result.rerender();
        },
    };
};

describe('useGenerationDisplay', () => {
    it('opens an active generation of the wizard for the wizard only', () => {
        const running = build();
        expect(renderDisplay('wizard', running).result.current).toMatchObject({
            generation: running,
            isOpen: true,
            isSuccess: false,
        });
        expect(renderDisplay('addData', running).result.current).toMatchObject({
            generation: undefined,
            isOpen: false,
            isSuccess: false,
        });
    });

    it('opens an active data add for the data add only', () => {
        const running = build({ kind: 'addData' });
        expect(renderDisplay('addData', running).result.current.isOpen).toBe(
            true,
        );
        expect(renderDisplay('wizard', running).result.current.isOpen).toBe(
            false,
        );
    });

    it('tells the success of a wizard generation seen running, until closed', () => {
        const { result, change } = renderDisplay('wizard', build());
        change(build({ status: 'done' }));
        expect(result.current).toMatchObject({
            isOpen: false,
            isSuccess: true,
        });
        act(() => result.current.closeSuccess());
        expect(result.current.isSuccess).toBe(false);
    });

    it('does not show a wizard generation already done when it mounts', () => {
        const { result } = renderDisplay('wizard', build({ status: 'done' }));
        expect(result.current).toMatchObject({
            isOpen: false,
            isSuccess: false,
        });
    });

    it('closes a data add once done', () => {
        const { result, change } = renderDisplay(
            'addData',
            build({ kind: 'addData' }),
        );
        change(build({ kind: 'addData', status: 'done' }));
        expect(result.current).toMatchObject({
            isOpen: false,
            isSuccess: false,
        });
    });

    it('keeps a held generation until released', () => {
        const failed = build({ status: 'error', phase: 'data' });
        const { result, change } = renderDisplay('wizard', failed);
        act(() => result.current.hold(failed));
        change(build({ status: 'stopped', phase: 'data' }));
        expect(result.current).toMatchObject({
            generation: failed,
            isOpen: true,
        });
        act(() => result.current.hold(undefined));
        expect(result.current.isOpen).toBe(false);
    });
});
