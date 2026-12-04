import { act, renderHook } from '@testing-library/react';
import { useTypewriter } from './useTypewriter';

describe('useTypewriter', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('reveals the text progressively and ends with the full text', () => {
        const text = 'one two three four five';
        const { result } = renderHook(() => useTypewriter(text, true));
        expect(result.current).toBe('');

        act(() => {
            jest.advanceTimersByTime(40);
        });
        expect(result.current).toBe('one ');

        act(() => {
            jest.advanceTimersByTime(40);
        });
        expect(result.current).toBe('one two ');

        // each word schedules the next one: one tick per act
        for (let tick = 0; tick < 3; tick++) {
            act(() => {
                jest.advanceTimersByTime(40);
            });
        }
        expect(result.current).toBe(text);
    });

    it('reveals one word every 40 ms by default', () => {
        const text = 'one two three';
        const { result } = renderHook(() => useTypewriter(text, true));
        expect(result.current).toBe('');

        act(() => {
            jest.advanceTimersByTime(39);
        });
        expect(result.current).toBe('');

        act(() => {
            jest.advanceTimersByTime(1);
        });
        expect(result.current).toBe('one ');

        act(() => {
            jest.advanceTimersByTime(40);
        });
        expect(result.current).toBe('one two ');
    });

    it('ends with the exact text when it starts with whitespace', () => {
        const text = '\nSaturne est une géante';
        const { result } = renderHook(() => useTypewriter(text, true));

        for (let tick = 0; tick < 4; tick++) {
            act(() => {
                jest.advanceTimersByTime(40);
            });
        }
        expect(result.current).toBe(text);
    });

    it('returns the full text at once when disabled', () => {
        const { result } = renderHook(() =>
            useTypewriter('one two three', false),
        );
        expect(result.current).toBe('one two three');
    });
});
