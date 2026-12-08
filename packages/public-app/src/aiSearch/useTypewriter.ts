import { useEffect, useMemo, useState } from 'react';

const TICK_MS = 40;

// reveals one more word every TICK_MS
export const useTypewriter = (text: string, enabled: boolean): string => {
    const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);
    const [count, setCount] = useState(0);
    const total = words.length;
    const reducedMotion =
        typeof window !== 'undefined' &&
        !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const active = enabled && !reducedMotion;

    useEffect(() => {
        setCount(0);
    }, [text]);

    useEffect(() => {
        if (!active || count >= total) {
            return;
        }
        const timer = setTimeout(
            () => setCount((current) => current + 1),
            TICK_MS,
        );
        return () => clearTimeout(timer);
    }, [active, count, total]);

    // the full text at the end: the words drop any leading whitespace, and
    // the answer is only done (aria-busy) once it equals the text
    return active && count < total ? words.slice(0, count).join('') : text;
};
