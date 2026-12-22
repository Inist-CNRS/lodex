import type { Field } from '@lodex/frontend-common/fields/types';
import { createContext, useMemo } from 'react';

export type GraphContextType = {
    portalContainer: React.RefObject<Element | null>;
    // Next to the field title, for the actions that belong to the field
    titleActionContainer?: React.RefObject<Element | null>;
    field?: Field;
};

export const GraphContext = createContext<GraphContextType | undefined>(
    undefined,
);

export function GraphContextProvider({
    children,
    field,
    portalContainer,
    titleActionContainer,
}: GraphPortalContextProviderProps) {
    const value = useMemo(
        () => ({ portalContainer, titleActionContainer, field }),
        [portalContainer, titleActionContainer, field],
    );

    return (
        <GraphContext.Provider value={value}>{children}</GraphContext.Provider>
    );
}

type GraphPortalContextProviderProps = {
    children: React.ReactNode;
} & GraphContextType;
